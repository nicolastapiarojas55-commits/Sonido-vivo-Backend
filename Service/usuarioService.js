const bcrypt = require('bcryptjs');
const repo = require('../Repository/usuarioRepository');
const { revocarTodasLasSesionesUsuario } = require('../Utils/tokens');
const error = (status, mensaje) => ({ status, mensaje });



async function listar() {
  return await repo.listar();
}

function validarId(id) {
  if (!Number.isInteger(Number(id))) throw error(400, 'Id inválido');
}


function validarAcceso(id, solicitante) {
  if (solicitante.tipo !== 'Administrador' && String(solicitante.id) !== String(id)) {
    throw error(403, 'No tienes permiso para acceder a este usuario');
  }
}

async function obtener(id, solicitante) {
  validarId(id);
  validarAcceso(id, solicitante);
  const usuario = await repo.buscarPorId(id);
  if (!usuario) throw error(404, 'Usuario no encontrado');
  return usuario;
}

async function actualizar(id, datos, solicitante) {
  validarId(id);
  validarAcceso(id, solicitante);
  const actual = await repo.buscarPorId(id);
  if (!actual) throw error(404, 'Usuario no encontrado');

  if (datos.tipo && datos.tipo !== actual.tipo && solicitante.tipo !== 'Administrador') {
    throw error(403, 'Solo el Administrador puede cambiar el rol');
  }
  if (datos.email && datos.email !== actual.email && await repo.buscarPorEmail(datos.email)) {
    throw error(409, 'El correo ya está registrado');
  }

  try {
    return await repo.actualizar(id, {
      nombre: datos.nombre ?? actual.nombre,
      apellidos: datos.apellidos ?? actual.apellidos,
      email: datos.email ?? actual.email,
      fechaNacimiento: datos.fechaNacimiento ?? actual.fecha_nacimiento,
      tipo: datos.tipo ?? actual.tipo
    });
  } catch (e) {
    if (e.code === '23505') throw error(409, 'El correo ya está registrado');
    throw e;
  }
}

async function eliminar(id, solicitante) {
  validarId(id);
  if (String(solicitante.id) === String(id))
    throw error(409, 'No puedes desactivar tu propia cuenta');
  if (!(await repo.desactivar(id))) throw error(404, 'Usuario no encontrado');
  await revocarTodasLasSesionesUsuario(req.params.id);

}

async function crearUsuario(entrada, tipo) {
  if (await repo.buscarPorEmail(entrada.email)) throw error(409, 'El correo ya está registrado');
  if (await repo.buscarPorRun(entrada.run)) throw error(409, 'El RUN ya está registrado');

  const hash = await bcrypt.hash(entrada.password, 10);
  try {
    return await repo.crear({ ...entrada, password: hash, tipo });
  } catch (e) {
    if (e.code === '23505') throw error(409, 'Usuario ya registrado');
    throw e;
  }
}
async function activar(id) {
  const usuario = await repo.buscarPorId(id);
  if (!usuario) throw error(404, 'Usuario no encontrado');
  if (usuario.activo) throw error(409, 'El usuario ya está activo');
  await repo.activar(id);
}

async function crear(entrada) {
  return await crearUsuario(entrada, entrada.tipo);
}

async function obtenerPerfil(id) {
  const perfil = await repo.buscarPerfil(id);
  if (!perfil) throw error(404, 'Usuario no encontrado');
  return perfil;
}

async function actualizarPerfil(id, datos) {
  const actual = await repo.buscarPorId(id);
  if (!actual) throw error(404, 'Usuario no encontrado');
  if (datos.email !== actual.email) {
    const otro = await repo.buscarPorEmail(datos.email);
    if (otro && otro.id !== actual.id) throw error(409, 'El correo ya está registrado');
  }
  try {
    return await repo.actualizarPerfil(id, actual.tipo, datos);
  } catch (e) {
    if (e.code === '23505') throw error(409, 'El correo ya está registrado');
    throw e;
  }
}

async function cambiarPassword(id, passwordActual, passwordNueva) {
  const hash = await repo.obtenerHash(id);
  if (!hash) throw error(404, 'Usuario no encontrado');
  if (!(await bcrypt.compare(passwordActual, hash)))
    throw error(400, 'La contraseña actual no es correcta'); // 400, no 401
  if (passwordActual === passwordNueva)
    throw error(400, 'La nueva contraseña debe ser distinta de la actual');
  await repo.actualizarPassword(id, await bcrypt.hash(passwordNueva, 10));
  await revocarTodasLasSesionesUsuario(req.params.id);

}

module.exports = { listar, obtener, actualizar, eliminar, crear, activar, obtenerPerfil, actualizarPerfil, cambiarPassword, crearUsuario };