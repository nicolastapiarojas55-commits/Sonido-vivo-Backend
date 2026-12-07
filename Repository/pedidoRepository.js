const pool = require('../Database/db');
const error = (status, mensaje) => Object.assign(new Error(mensaje), { status });

const BASE = `
  SELECT p.id, p.usuario_id AS "usuarioId", p.fecha, p.estado,
         p.tipo_entrega AS "tipoEntrega", p.direccion, p.total::float8 AS total,
         p.empresa_envio AS "empresaEnvio", p.codigo_seguimiento AS "codigoSeguimiento",
         u.nombre || ' ' || u.apellidos AS "clienteNombre",
         u.email AS "clienteEmail",
         pt.id AS "puntoRetiroId", pt.nombre AS "puntoRetiroNombre",
         pt.direccion AS "puntoRetiroDireccion",
         pt.latitud AS "puntoRetiroLatitud", pt.longitud AS "puntoRetiroLongitud",
         COALESCE(json_agg(json_build_object(
           'codigo', pr.codigo, 'nombre', pr.nombre,
           'cantidad', d.cantidad, 'precio', d.precio_unitario::float8
         ) ORDER BY d.id) FILTER (WHERE d.id IS NOT NULL), '[]') AS items
  FROM pedido p
  JOIN usuario u ON u.id = p.usuario_id
  LEFT JOIN punto_retiro pt ON pt.id = p.punto_retiro_id
  LEFT JOIN detalle_pedido d ON d.pedido_id = p.id
  LEFT JOIN producto pr ON pr.id = d.producto_id`;
  
async function crear(usuarioId, tipoEntrega, direccion, items, puntoRetiroId = null) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const lineas = [];
    const sinStock = [];
    for (const item of items) {
      const r = await client.query(
        'SELECT id, nombre, precio::float8 AS precio, stock FROM producto WHERE codigo = $1 FOR UPDATE',
        [item.codigo]
      );
      if (r.rows.length === 0) throw error(404, 'El producto ' + item.codigo + ' no existe');
      const p = r.rows[0];
      if (item.cantidad > p.stock) sinStock.push(p.nombre + ' (disponible: ' + p.stock + ')');
      lineas.push({ producto: p, cantidad: item.cantidad });
    }
    if (sinStock.length > 0) throw error(409, 'Stock insuficiente: ' + sinStock.join(', '));

    const total = lineas.reduce((suma, l) => suma + l.producto.precio * l.cantidad, 0);
    const ped = await client.query(
      `INSERT INTO pedido (usuario_id, tipo_entrega, direccion, total, punto_retiro_id)
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [usuarioId, tipoEntrega, direccion, total, puntoRetiroId]
    );
    const pedidoId = ped.rows[0].id;
    await registrarHistorial(client, pedidoId, null, 'En preparación', usuarioId);
    for (const l of lineas) {
      await client.query(
        'INSERT INTO detalle_pedido (pedido_id, producto_id, cantidad, precio_unitario) VALUES ($1, $2, $3, $4)',
        [pedidoId, l.producto.id, l.cantidad, l.producto.precio]
      );
      await client.query('UPDATE producto SET stock = stock - $1 WHERE id = $2', [l.cantidad, l.producto.id]);
    }
    await client.query('COMMIT');
    return pedidoId;
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}

async function listar(usuarioId) {
  const r = await pool.query(
    BASE + ' WHERE ($1::int IS NULL OR p.usuario_id = $1) GROUP BY p.id, u.id, pt.id ORDER BY p.id DESC',
    [usuarioId]
  );
  return r.rows;
}

async function buscarPorId(id) {
  const r = await pool.query(BASE + ' WHERE p.id = $1 GROUP BY p.id, u.id, pt.id', [id]);
  const pedido = r.rows[0];
  if (!pedido) return null;
  pedido.historial = await listarHistorial(id);
  return pedido;
}

async function actualizarEstado(id, nuevoEstado, seguimiento = null, usuarioId=null) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const ped = await client.query(
      'SELECT estado FROM pedido WHERE id = $1 FOR UPDATE',
      [id]
    );

    if (ped.rows.length === 0) {
      await client.query('ROLLBACK');
      return false;
    }

    if (ped.rows[0].estado === 'Cancelado' && nuevoEstado === 'Cancelado') {
      await client.query('ROLLBACK');
      return false;
    }

    if (nuevoEstado === 'Cancelado' && ped.rows[0].estado !== 'En preparación') {
      await client.query('ROLLBACK');
      return false;
    }

    if (nuevoEstado === 'Cancelado') {
      const detalles = await client.query(
        'SELECT producto_id, cantidad FROM detalle_pedido WHERE pedido_id = $1',
        [id]
      );

      for (const item of detalles.rows) {
        await client.query(
          'UPDATE producto SET stock = stock + $1 WHERE id = $2',
          [item.cantidad, item.producto_id]
        );
      }
    }

    // 3. Actualizar el estado del pedido
    const res = await client.query(
      `UPDATE pedido
       SET estado = $1,
           empresa_envio = COALESCE($3::varchar, empresa_envio),
           codigo_seguimiento = COALESCE($4::varchar, codigo_seguimiento)
       WHERE id = $2 RETURNING id`,
      [nuevoEstado, id, seguimiento?.empresaEnvio ?? null, seguimiento?.codigoSeguimiento ?? null]
    );
    
    if (res.rowCount > 0) {
      await registrarHistorial(client, id, ped.rows[0].estado, nuevoEstado, usuarioId);
    }

    await client.query('COMMIT');
    return res.rowCount > 0;
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}

async function registrarHistorial(client, pedidoId, estadoAnterior, estadoNuevo, usuarioId) {
  await client.query(
    `INSERT INTO pedido_historial (pedido_id, estado_anterior, estado_nuevo, usuario_id)
     VALUES ($1, $2, $3, $4)`,
    [pedidoId, estadoAnterior, estadoNuevo, usuarioId]
  );
}

async function listarHistorial(pedidoId) {
  const r = await pool.query(
    `SELECT h.estado_nuevo AS estado, h.fecha, u.tipo AS rol
     FROM pedido_historial h
     LEFT JOIN usuario u ON u.id = h.usuario_id
     WHERE h.pedido_id = $1
     ORDER BY h.fecha, h.id`,
    [pedidoId]
  );
  return r.rows;
}

module.exports = { crear, listar, buscarPorId, actualizarEstado, registrarHistorial, listarHistorial };