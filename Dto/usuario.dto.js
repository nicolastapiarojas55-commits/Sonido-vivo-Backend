const { ROLES, PASSWORD_MIN, PASSWORD_MAX, PATRONES } = require('../constants/usuario.constants');
const { validarCorreo, validarFecha } = require('../Utils/validadores');
const error = (status, mensaje) => ({ status, mensaje });

function registroRequestDto(body) {
    const { run, nombre, apellidos, email, password, fechaNacimiento, direccion, telefono, comunaId } = body || {};

    if (!run || !nombre || !apellidos || !email || !password) {
        throw error(400, 'Faltan campos obligatorios');
    }

    const runNorm = String(run).trim().toUpperCase();
    const emailNorm = String(email).trim().toLowerCase();

    if (!PATRONES.run.test(runNorm)) throw error(400, 'RUN inválido');
    validarPassword(password);
    validarCorreo(emailNorm);
    if(fechaNacimiento) {
        validarFecha(fechaNacimiento);
    }

    return {
        run: runNorm,
        nombre: String(nombre).trim(),
        apellidos: String(apellidos).trim(),
        email: emailNorm,
        password: password,
        fechaNacimiento: fechaNacimiento || null,
        direccion: direccion ? String(direccion).trim() : null,
        telefono: telefono ? String(telefono).trim() : null,
        comunaId: comunaId || null
    }
}

function loginRequestDto(body) {
    const { email, password } = body || {};

    if (!email || !password) {
        throw error(400, 'Faltan credenciales');
    }

    return {
        email: String(email).trim().toLowerCase(),
        password: password
    };
}

function validarPassword(password) {
    if (typeof password !== 'string' || password.length < PASSWORD_MIN || password.length > PASSWORD_MAX) {
        throw error(400, `La contraseña debe tener entre ${PASSWORD_MIN} y ${PASSWORD_MAX} caracteres`);
    }
}

function crearUsuarioRequestDto(body) {
    const datos = registroRequestDto(body);
    const tipo = body?.tipo;
    if (!ROLES.includes(tipo)) throw error(400, 'Rol inválido');
    return { ...datos, tipo };
}

function actualizarRequestDto(body) {
    const { nombre, apellidos, email, fechaNacimiento, tipo } = body || {};
    const datos = {};

    if (nombre !== undefined) {
        if (!String(nombre).trim()) throw error(400, 'Nombre inválido');
        datos.nombre = String(nombre).trim();
    }
    if (apellidos !== undefined) {
        if (!String(apellidos).trim()) throw error(400, 'Apellidos inválidos');
        datos.apellidos = String(apellidos).trim();
    }
    if (email !== undefined) {
        const emailNorm = String(email).trim().toLowerCase();
        validarCorreo(emailNorm);
        datos.email = emailNorm;
    }
    if (fechaNacimiento) {
        validarFecha(fechaNacimiento);
        datos.fechaNacimiento = fechaNacimiento;
    }
    if (tipo !== undefined) {
        if (!ROLES.includes(tipo)) throw error(400, 'Rol inválido');
        datos.tipo = tipo;
    }
    return datos;
}

function actualizarPerfilRequestDto(body = {}) {
  const nombre = String(body.nombre ?? '').trim();
  const apellidos = String(body.apellidos ?? '').trim();
  const email = String(body.email ?? '').trim().toLowerCase();
  if (nombre.length < 2 || nombre.length > 50) throw error(400, 'Nombre inválido');
  if (apellidos.length < 2 || apellidos.length > 50) throw error(400, 'Apellidos inválidos');
  validarCorreo(email);

  const fechaNacimiento = body.fechaNacimiento || null;
  if (fechaNacimiento) validarFecha(fechaNacimiento);

  const telefono = body.telefono ? String(body.telefono).trim() : null;
  if (telefono && !/^\+?\d{8,12}$/.test(telefono)) throw error(400, 'Teléfono inválido');

  const comunaId = body.comunaId ? Number(body.comunaId) : null;
  if (comunaId !== null && !Number.isInteger(comunaId)) throw error(400, 'Comuna inválida');

  const direccion = body.direccion ? String(body.direccion).trim() : null;
  if (direccion && direccion.length > 100) throw error(400, 'La dirección no puede superar 100 caracteres');

  return { nombre, apellidos, email, fechaNacimiento, telefono, comunaId, direccion };
}

function cambiarPasswordRequestDto(body = {}) {
  const { passwordActual, passwordNueva } = body;
  if (typeof passwordActual !== 'string' || !passwordActual)
    throw error(400, 'Debes indicar la contraseña actual');
  validarPassword(passwordNueva);
  return { passwordActual, passwordNueva };
}

module.exports = { registroRequestDto, loginRequestDto, crearUsuarioRequestDto, actualizarRequestDto, actualizarPerfilRequestDto, cambiarPasswordRequestDto };