const bcrypt = require('bcryptjs');
const repo = require('../Repository/usuarioRepository');
const { crearUsuario } = require('./usuarioService');

const error = (status, mensaje) => ({ status, mensaje });

async function registrar(datos) {
  const usuarioCreado = await crearUsuario(datos, 'Cliente');
  return {
    mensaje: 'Usuario registrado exitosamente',
    usuario: {
      id: usuarioCreado.id,
      nombre: usuarioCreado.nombre,
      email: usuarioCreado.email,
      tipo: usuarioCreado.tipo
    }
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
      tipo: usuario.tipo
    }
  };
}

module.exports = { registrar, login };