const bcrypt = require('bcryptjs');
const repo = require('../Repository/usuarioRepository');
const error = (status, mensaje) => ({ status, mensaje });
const { generarToken } = require('../Utils/jwt');
const { crearUsuario } = require('./usuarioService');

async function registrar(datos) {
  const usuarioCreado = await crearUsuario(datos, 'Cliente');
  const token = await generarToken({ id: usuarioCreado.id, email: usuarioCreado.email, tipo: usuarioCreado.tipo });
  return {
    mensaje: 'Usuario registrado exitosamente', token, usuario: usuarioCreado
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

  const payload = {
    id: usuario.id,
    email: usuario.email,
    tipo: usuario.tipo
  };
  const token = await generarToken(payload);

  return {
    mensaje: `Bienvenido ${usuario.nombre} a tienda sonido vivo`,
    token: token,
    usuario: {
      id: usuario.id,
      nombre: usuario.nombre,
      tipo: usuario.tipo
    }
  };
}

module.exports = { registrar, login};