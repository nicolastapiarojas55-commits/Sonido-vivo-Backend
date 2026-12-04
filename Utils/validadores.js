const { PATRONES, DOMINIOS_VALIDOS } = require('../constants/usuario.constants');
const { ENTREGAS } = require('../constants/pedido.constants');

const error = (status, mensaje) => Object.assign(new Error(mensaje), { status });

function validarCorreo(email) {
    if (!PATRONES.correo.test(email)) throw error(400, 'Correo inválido');
    const dominio = email.split('@')[1];
    if (!DOMINIOS_VALIDOS.includes(dominio)) {
        throw error(400, `Dominio no permitido. Usa: ${DOMINIOS_VALIDOS.map(d => '@' + d).join(', ')}`);
    }
}

function validarFecha(fecha) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
        throw error(400, 'Fecha de nacimiento inválida (usa AAAA-MM-DD)');
    }
    const d = new Date(`${fecha}T00:00:00Z`);
    if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== fecha) {
        throw error(400, 'La fecha de nacimiento no existe');
    }
    if (d > new Date()) throw error(400, 'La fecha de nacimiento no puede ser futura');
}

function validarYAgrupar(body) {
  const { tipoEntrega, direccion, items } = body || {};
  if (!ENTREGAS.includes(tipoEntrega)) throw error(400, 'Forma de entrega inválida');
  const despacho = tipoEntrega === ENTREGAS[0];
  if (despacho && (typeof direccion !== 'string' || !direccion.trim() || direccion.length > 100))
    throw error(400, 'La dirección de despacho es obligatoria (máximo 100 caracteres)');
  if (!Array.isArray(items) || items.length === 0) throw error(400, 'El pedido debe tener al menos un producto');

  const porCodigo = new Map();
  for (const it of items) {
    if (!it || typeof it.codigo !== 'string' || !Number.isInteger(it.cantidad) || it.cantidad < 1)
      throw error(400, 'Cada producto necesita codigo y cantidad entera mayor a 0');
    porCodigo.set(it.codigo, (porCodigo.get(it.codigo) || 0) + it.cantidad);
  }
  return {
    tipoEntrega,
    direccion: despacho ? direccion.trim() : null,
    items: [...porCodigo].map(([codigo, cantidad]) => ({ codigo, cantidad }))
  };
}

module.exports = {
    validarCorreo,
    validarFecha,
    validarYAgrupar
};