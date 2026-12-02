const service = require('../Service/authService');
const usuarioRepo = require('../Repository/usuarioRepository');
const { revocarToken } = require('../Utils/tokenBlacklist');
const { registroRequestDto, loginRequestDto } = require('../Dto/usuario.dto');

async function login(req, res) {
  try {
    const entrada = loginRequestDto(req.body);
    const resultado = await service.login(entrada);
    res.status(200).json(resultado);
  } catch (e) {
    if (e.status) return res.status(e.status).json({ error: e.mensaje });
    console.error(e);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
}

async function registrar(req, res) {
  try {
    const entrada = registroRequestDto(req.body)
    const resultado = await service.registrar(entrada);
    res.status(201).json(resultado);
  } catch (e) {
    if (e.status) return res.status(e.status).json({ error: e.mensaje });
    console.error(e);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
}

function logout(req, res) {
  revocarToken(req.token, req.usuario.exp);
  return res.status(200).json({ mensaje: 'Sesión cerrada correctamente' });
}

async function me(req, res) {
  try{
    const usuario = await usuarioRepo.buscarPorId(req.usuario.id);
    if (!usuario || !usuario.activo) {
      return res.status(401).json({ error: 'Sesión no válida o usuario inactivo' });
    }
    return res.status(200).json({ usuario });
  }catch(e){
    console.error(e);
    return res.status(500).json({error: 'Error interno del servidor'});
  }
}

module.exports = { login, registrar, logout, me };