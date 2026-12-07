const repo = require('../Repository/pedidoRepository');
const { ESTADOS, TRANSICIONES, EMPRESAS_ENVIO, ENTREGAS } = require('../constants/pedido.constants');
const { validarYAgrupar } = require('../Utils/validadores');
const ENTREGA_DESPACHO = 'Despacho a domicilio';
const puntoRepo = require('../Repository/puntoRetiroRepository');
const ENTREGA_RETIRO = ENTREGAS[1];

const error = (status, mensaje) => Object.assign(new Error(mensaje), { status });

async function crear(usuario, body) {
  const datos = validarYAgrupar(body);

  let puntoRetiroId = null;
  if (datos.tipoEntrega === ENTREGA_RETIRO) {
    puntoRetiroId = Number(body.puntoRetiroId);
    if (!Number.isInteger(puntoRetiroId) || puntoRetiroId <= 0)
      throw error(400, 'Seleccione un punto de retiro');
    if (!(await puntoRepo.buscarActivoPorId(puntoRetiroId)))
      throw error(400, 'El punto de retiro seleccionado no está disponible');
  }

  const id = await repo.crear(usuario.id, datos.tipoEntrega, datos.direccion, datos.items, puntoRetiroId);
  return await repo.buscarPorId(id);
}

async function listar(usuario) {
  return await repo.listar(usuario.tipo === 'Cliente' ? usuario.id : null);
}

async function obtener(id, usuario) {
  const pedido = await repo.buscarPorId(id);
  if (!pedido) throw error(404, 'Pedido no encontrado');
  if (usuario.tipo === 'Cliente' && pedido.usuarioId !== usuario.id)
    throw error(403, 'No puedes ver pedidos de otra persona');
  return pedido;
}

async function cambiarEstado(id, nuevoEstado, usuario, body = {}) {
  if (!ESTADOS.includes(nuevoEstado)) throw error(400, 'Estado inválido');

  const pedido = await repo.buscarPorId(id);
  if (!pedido) throw error(404, 'Pedido no encontrado');

  const rolesPermitidos = TRANSICIONES[pedido.estado]?.[nuevoEstado];
  if (!rolesPermitidos) throw error(409, `No se puede pasar de "${pedido.estado}" a "${nuevoEstado}"`);

  if (!rolesPermitidos.includes(usuario.tipo)) throw error(403, `El rol "${usuario.tipo}" no tiene permiso para realizar este cambio`);

  if (nuevoEstado === 'Cancelado' && pedido.usuarioId !== usuario.id) {
    throw error(403, 'Solo el dueño del pedido puede cancelarlo');
  }

  let seguimiento = null;
  if (nuevoEstado === 'Despachado' && pedido.tipoEntrega === ENTREGA_DESPACHO) {
    seguimiento = validarSeguimiento(body);
  }

  const actualizado = await repo.actualizarEstado(id, nuevoEstado, seguimiento, usuario.id);
  if (!actualizado) throw error(409, 'No se pudo actualizar el estado del pedido');

  return await repo.buscarPorId(id);
}

function validarSeguimiento(body) {
  const empresaEnvio = String(body.empresaEnvio ?? '').trim();
  const codigoSeguimiento = String(body.codigoSeguimiento ?? '').trim();
  if (!EMPRESAS_ENVIO.includes(empresaEnvio))
    throw error(400, 'Seleccione una empresa de envío válida');
  if (!/^[A-Za-z0-9-]{6,30}$/.test(codigoSeguimiento))
    throw error(400, 'El código de seguimiento debe tener entre 6 y 30 caracteres (letras, números o guion)');
  return { empresaEnvio, codigoSeguimiento };
}

module.exports = { crear, listar, obtener, cambiarEstado };