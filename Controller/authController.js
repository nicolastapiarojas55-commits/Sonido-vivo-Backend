const service = require('../Service/authService');
const usuarioRepo = require('../Repository/usuarioRepository');
const { registroRequestDto, loginRequestDto } = require('../Dto/usuario.dto');
const {
  emitirSesion,
  limpiarCookiesSesion,
  revocarSesion,
} = require('../Utils/tokens');

function limpiarUsuario(usuario) {
  if (!usuario) return null;
  const { password, contrasena, clave, ...seguro } = usuario;
  return seguro;
}

function responderError(res, e) {
  if (e.status) return res.status(e.status).json({ error: e.mensaje });
  console.error(e);
  return res.status(500).json({ error: 'Error interno del servidor' });
}

async function login(req, res) {
  try {
    const entrada = loginRequestDto(req.body);
    const resultado = await service.login(entrada);
    const usuario = limpiarUsuario(resultado.usuario ?? resultado);

    await emitirSesion(res, usuario);
    return res.status(200).json({ usuario });
  } catch (e) {
    responderError(res, e);
  }
}

async function registrar(req, res) {
  try {
    const entrada = registroRequestDto(req.body);
    const resultado = await service.registrar(entrada);
    const usuario = limpiarUsuario(resultado.usuario ?? resultado);

    await emitirSesion(res, usuario);
    return res.status(201).json({ usuario });
  } catch (e) {
    responderError(res, e);
  }
}

async function logout(req, res) {
  try {
    await revocarSesion(req, res);
    return res.status(200).json({ mensaje: 'Sesión cerrada correctamente' });
  } catch (e) {
    responderError(res, e);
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
    responderError(res, e);
  }
}

async function refresh(req, res) {
  try {
    const token = req.cookies?.refresh_token;
    await service.refrescarSesion(token, res);
    return res.status(200).json({ mensaje: 'Sesión renovada' });
  } catch (e) {
    limpiarCookiesSesion(res);
    return res.status(e.status || 401).json({ error: e.mensaje || 'Sesión expirada' });
  }
}

module.exports = { login, registrar, logout, me, refresh };