const service = require('../Service/authService');
const usuarioRepo = require('../Repository/usuarioRepository');
const { registroRequestDto, loginRequestDto } = require('../Dto/usuario.dto');
const { redisClient } = require('../config/redis');
const {
  emitirSesion,
  verificarRefreshToken,
  limpiarCookiesSesion,
  revocarSesion,
  revocarTodasLasSesionesUsuario
} = require('../Utils/tokens');

function limpiarUsuario(usuario) {
  if (!usuario) return null;
  const { password, contrasena, clave, ...seguro } = usuario;
  return seguro;
}

async function login(req, res) {
  try {
    const entrada = loginRequestDto(req.body);
    const resultado = await service.login(entrada);
    const usuario = limpiarUsuario(resultado.usuario ?? resultado);

    await emitirSesion(res, usuario);
    return res.status(200).json({ usuario });
  } catch (e) {
    if (e.status) return res.status(e.status).json({ error: e.mensaje });
    console.error(e);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
}

async function registrar(req, res) {
  try {
    const entrada = registroRequestDto(req.body);
    const resultado = await service.registrar(entrada);
    const usuario = limpiarUsuario(resultado.usuario ?? resultado);

    // Si tu flujo deja al usuario logueado apenas se registra, emitimos sesión de inmediato
    await emitirSesion(res, usuario);
    return res.status(201).json({ usuario });
  } catch (e) {
    if (e.status) return res.status(e.status).json({ error: e.mensaje });
    console.error(e);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
}

async function logout(req, res) {
  try {
    await revocarSesion(req, res);
    return res.status(200).json({ mensaje: 'Sesión cerrada correctamente' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
}

async function me(req, res) {
  try {
    const usuario = await usuarioRepo.buscarPorId(req.usuario.id);
    if (!usuario || !usuario.activo) {
      await revocarSesion(req, res);
      return res.status(401).json({ error: 'Sesión no válida o usuario inactivo' });
    }
    return res.status(200).json({ usuario: limpiarUsuario(usuario) });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
}

async function refresh(req, res) {
  try {
    const token = req.cookies?.refresh_token;
    if (!token) {
      return res.status(401).json({ error: 'No hay refresh token' });
    }

    let payload;
    try {
      payload = await verificarRefreshToken(token);
    } catch {
      limpiarCookiesSesion(res);
      return res.status(401).json({ error: 'Refresh token expirado o inválido' });
    }

    const claveRedis = `refresh:${payload.sub}:${payload.jti}`;
    const consumido = await redisClient.del(claveRedis);

    // Si el JWT era válido pero ya no estaba en Redis, hubo reuso: revocamos todas sus sesiones
    if (!consumido) {
      await revocarTodasLasSesionesUsuario(payload.sub);
      limpiarCookiesSesion(res);
      return res.status(401).json({ error: 'Sesión revocada por seguridad' });
    }

    const usuarioId = Number.isNaN(Number(payload.sub)) ? payload.sub : Number(payload.sub);
    const usuario = await usuarioRepo.buscarPorId(usuarioId);
    if (!usuario || !usuario.activo) {
      limpiarCookiesSesion(res);
      return res.status(401).json({ error: 'Usuario inactivo o no encontrado' });
    }

    await emitirSesion(res, limpiarUsuario(usuario));
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
}

module.exports = { login, registrar, logout, me, refresh };