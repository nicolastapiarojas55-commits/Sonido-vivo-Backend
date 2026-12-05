const crypto = require('crypto');
const { redisClient } = require('../config/redis');

const josePromise = import('jose');
const encoder = new TextEncoder();

const ISSUER = 'sonido-vivo-api';
const AUDIENCE = 'sonido-vivo-web';
const TTL_ACCESS_MS = 15 * 60 * 1000;      // 15 minutos
const TTL_REFRESH_SEG = 7 * 24 * 60 * 60;  // 7 días
const TTL_REFRESH_MS = TTL_REFRESH_SEG * 1000;

function obtenerClave(nombreEnv) {
    const secreto = process.env[nombreEnv];
    if (!secreto || secreto.length < 32) {
        throw new Error(`Falta ${nombreEnv} en .env o tiene menos de 32 caracteres`);
    }
    return encoder.encode(secreto);
}

const OPCIONES_COOKIE_ACCESS = {
    httpOnly: true,
    secure: process.env.HTTPS === 'true',
    sameSite: 'lax',
    path: '/',
    maxAge: TTL_ACCESS_MS
};

const OPCIONES_COOKIE_REFRESH = {
    httpOnly: true,
    secure: process.env.HTTPS === 'true',
    sameSite: 'lax',
    path: '/api/v1/auth',
    maxAge: TTL_REFRESH_MS
};

async function firmarAccessToken(usuario) {
    const { SignJWT } = await josePromise;
    return new SignJWT({
        tipo: usuario.tipo,
        correo: usuario.email ?? usuario.correo
    })
        .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
        .setSubject(String(usuario.id))
        .setIssuer(ISSUER)
        .setAudience(AUDIENCE)
        .setIssuedAt()
        .setExpirationTime('15m')
        .sign(obtenerClave('JWT_ACCESS_SECRET'));
}

async function firmarRefreshToken(usuarioId, jti) {
    const { SignJWT } = await josePromise;
    return new SignJWT({ jti })
        .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
        .setSubject(String(usuarioId))
        .setIssuer(ISSUER)
        .setAudience(AUDIENCE)
        .setIssuedAt()
        .setExpirationTime('7d')
        .sign(obtenerClave('JWT_REFRESH_SECRET'));
}

async function verificarAccessToken(token) {
    const { jwtVerify } = await josePromise;
    const { payload } = await jwtVerify(token, obtenerClave('JWT_ACCESS_SECRET'), {
        issuer: ISSUER,
        audience: AUDIENCE,
        algorithms: ['HS256']
    });
    return payload;
}

async function verificarRefreshToken(token) {
    const { jwtVerify } = await josePromise;
    const { payload } = await jwtVerify(token, obtenerClave('JWT_REFRESH_SECRET'), {
        issuer: ISSUER,
        audience: AUDIENCE,
        algorithms: ['HS256']
    });
    return payload;
}

async function emitirSesion(res, usuario) {
    const jti = crypto.randomUUID();
    const [accessToken, refreshToken] = await Promise.all([
        firmarAccessToken(usuario),
        firmarRefreshToken(usuario.id, jti)
    ]);

    await redisClient.set(`refresh:${usuario.id}:${jti}`, '1', {
        EX: TTL_REFRESH_SEG
    });

    res.cookie('access_token', accessToken, OPCIONES_COOKIE_ACCESS);
    res.cookie('refresh_token', refreshToken, OPCIONES_COOKIE_REFRESH);
}

function limpiarCookiesSesion(res) {
    const { maxAge: _a, ...baseAccess } = OPCIONES_COOKIE_ACCESS;
    const { maxAge: _r, ...baseRefresh } = OPCIONES_COOKIE_REFRESH;
    res.clearCookie('access_token', baseAccess);
    res.clearCookie('refresh_token', baseRefresh);
}

async function revocarSesion(req, res) {
    const token = req.cookies?.refresh_token;
    if (token) {
        try {
            const payload = await verificarRefreshToken(token);
            await redisClient.del(`refresh:${payload.sub}:${payload.jti}`);
        } catch {
            // Token expirado o inválido; igual limpiamos cookies
        }
    }
    limpiarCookiesSesion(res);
}

async function revocarTodasLasSesionesUsuario(usuarioId) {
    const claves = await redisClient.keys(`refresh:${usuarioId}:*`);
    if (claves.length > 0) {
        await redisClient.del(claves);
    }
}

module.exports = {
    verificarAccessToken,
    verificarRefreshToken,
    emitirSesion,
    limpiarCookiesSesion,
    revocarSesion,
    revocarTodasLasSesionesUsuario
};