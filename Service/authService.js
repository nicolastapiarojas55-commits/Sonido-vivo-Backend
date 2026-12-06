const bcrypt = require('bcryptjs');
const repo = require('../Repository/usuarioRepository');
const { redisClient } = require('../config/redis');
const { crearUsuario } = require('./usuarioService');
const {
  verificarRefreshToken,
  emitirSesion,
  revocarTodasLasSesionesUsuario,
} = require('../Utils/tokens');

const error = (status, mensaje) => ({ status, mensaje });

async function registrar(datos) {
  const usuarioCreado = await crearUsuario(datos, 'Cliente');
  return {
    mensaje: 'Usuario registrado exitosamente',
    usuario: {
      id: usuarioCreado.id,
      nombre: usuarioCreado.nombre,
      email: usuarioCreado.email,
      tipo: usuarioCreado.tipo,
    },
  };
}

async function login(datos) {
  const { email, password } = datos;

  const usuario = await repo.buscarPorEmail(email);
  if (!usuario || !usuario.activo) throw error(401, 'Credenciales incorrectas');

  const passwordValida = await bcrypt.compare(password, usuario.password);
  if (!passwordValida) {
    throw error(401, 'Credenciales incorrectas');
  }

  return {
    mensaje: `Bienvenido ${usuario.nombre} a tienda sonido vivo`,
    usuario: {
      id: usuario.id,
      nombre: usuario.nombre,
      email: usuario.email,
      tipo: usuario.tipo,
    },
  };
}

async function refrescarSesion(refreshToken, res) {
  if (!refreshToken) {
    throw error(401, 'Refresh token no proporcionado');
  }

  let payload;
  try {
    payload = await verificarRefreshToken(refreshToken);
  } catch {
    throw error(401, 'Refresh token inválido o expirado');
  }

  const claveRedis = `refresh:${payload.sub}:${payload.jti}`;
  const existe = await redisClient.get(claveRedis);

  if (!existe) {
    await revocarTodasLasSesionesUsuario(payload.sub);
    throw error(401, 'Sesión revocada o token reutilizado');
  }

  await redisClient.del(claveRedis);

  const usuario = await repo.buscarPorId(payload.sub);
  if (!usuario || !usuario.activo) {
    throw error(401, 'Usuario inactivo o no encontrado');
  }

  await emitirSesion(res, usuario);
}

async function obtenerUsuarioActual(usuarioId) {
  const usuario = await repo.buscarPorId(usuarioId);
  if (!usuario || !usuario.activo) {
    throw error(401, 'Usuario inactivo o no encontrado');
  }
  return usuario;
}

module.exports = {
  registrar,
  login,
  refrescarSesion,
  obtenerUsuarioActual,
};