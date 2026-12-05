const service = require('../Service/usuarioService');
const { crearUsuarioRequestDto, actualizarRequestDto, actualizarPerfilRequestDto, cambiarPasswordRequestDto } = require('../Dto/usuario.dto');
const { revocarTodasLasSesionesUsuario } = require('../Utils/tokens');


async function listar(req, res) {
  try {
    const usuarios = await service.listar();
    res.status(200).json(usuarios);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Error al obtener usuarios' });
  }
}
function responderError(res, e) {
  if (e.status) return res.status(e.status).json({ error: e.mensaje });
  console.error(e);
  res.status(500).json({ error: 'Error interno del servidor' });
}

async function obtener(req, res) {
  try { res.status(200).json(await service.obtener(req.params.id, req.usuario)); }
  catch (e) { responderError(res, e); }
}

async function actualizar(req, res) {
  try { 
    const datos = actualizarRequestDto(req.body);
    res.status(200).json(await service.actualizar(req.params.id, datos, req.usuario)); }
  catch (e) { responderError(res, e); }
}

async function eliminar(req, res) {
  try { 
    await service.eliminar(req.params.id, req.usuario); 
    await revocarTodasLasSesionesUsuario(req.params.id);
    res.status(204).send(); 
  }
  catch (e) { responderError(res, e); }
}

async function activar(req, res) {
  try { await service.activar(Number(req.params.id)); res.status(204).send(); }
  catch (e) { responderError(res, e); }
}

async function crear(req, res) {
  try { 
    const datos = crearUsuarioRequestDto(req.body);
    res.status(201).json(await service.crear(datos)); }
  catch (e) { responderError(res, e); }
}

async function obtenerPerfil(req, res) {
  try { res.status(200).json(await service.obtenerPerfil(req.usuario.id)); }
  catch (e) { responderError(res, e); }
}
async function actualizarPerfil(req, res) {
  try {
    const datos = actualizarPerfilRequestDto(req.body);
    res.status(200).json(await service.actualizarPerfil(req.usuario.id, datos));
  } catch (e) { responderError(res, e); }
}
async function cambiarPassword(req, res) {
  try {
    const { passwordActual, passwordNueva } = cambiarPasswordRequestDto(req.body);
    await service.cambiarPassword(req.usuario.id, passwordActual, passwordNueva);
    revocarTodasLasSesionesUsuario(req.usuario.id)
    res.status(204).send();
  } catch (e) { responderError(res, e); }
}

module.exports = { listar, obtener, actualizar, eliminar, crear, activar, obtenerPerfil, actualizarPerfil, cambiarPassword };