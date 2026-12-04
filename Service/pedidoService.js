const repo = require('../Repository/pedidoRepository');
const { ESTADOS, TRANSICIONES } = require('../constants/pedido.constants');
const { validarYAgrupar } = require('../Utils/validadores');

const error = (status, mensaje) => Object.assign(new Error(mensaje), { status });

async function crear(usuario, body) {
  const datos = validarYAgrupar(body);
  const id = await repo.crear(usuario.id, datos.tipoEntrega, datos.direccion, datos.items);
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

async function cambiarEstado(id, nuevoEstado, usuario) {
  if (!ESTADOS.includes(nuevoEstado)) throw error(400, 'Estado inválido');

  const pedido = await repo.buscarPorId(id);
  if (!pedido) throw error(404, 'Pedido no encontrado');

  const rolesPermitidos = TRANSICIONES[pedido.estado]?.[nuevoEstado];
  if (!rolesPermitidos) throw error(409, `No se puede pasar de "${pedido.estado}" a "${nuevoEstado}"`);

  if (!rolesPermitidos.includes(usuario.tipo)) throw error(403, `El rol "${usuario.tipo}" no tiene permiso para realizar este cambio`);

  if (nuevoEstado === 'Cancelado' && pedido.usuarioId !== usuario.id) {
    throw error(403, 'Solo el dueño del pedido puede cancelarlo');
  }

  const actualizado = await repo.actualizarEstado(id, nuevoEstado);
  if (!actualizado) throw error(409, 'No se pudo actualizar el estado del pedido');

  return await repo.buscarPorId(id);
}

module.exports = { crear, listar, obtener, cambiarEstado };