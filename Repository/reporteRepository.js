const pool = require('../Database/db'); 


const FECHA_CL = "(p.fecha AT TIME ZONE 'UTC' AT TIME ZONE 'America/Santiago')::date";
const FILTRO = 'WHERE ' + FECHA_CL + ' BETWEEN $1::date AND $2::date';

async function resumen(desde, hasta) {
  const r = await pool.query(
    `SELECT COUNT(*)::int AS "cantidadPedidos",
            COALESCE(SUM(p.total), 0)::float8 AS "totalVentas"
     FROM pedido p ${FILTRO}`,
    [desde, hasta]
  );
  return r.rows[0];
}

async function unidadesVendidas(desde, hasta) {
  const r = await pool.query(
    `SELECT COALESCE(SUM(d.cantidad), 0)::int AS unidades
     FROM detalle_pedido d JOIN pedido p ON p.id = d.pedido_id ${FILTRO}`,
    [desde, hasta]
  );
  return r.rows[0].unidades;
}

async function porEstado(desde, hasta) {
  const r = await pool.query(
    `SELECT p.estado, COUNT(*)::int AS cantidad, COALESCE(SUM(p.total), 0)::float8 AS total
     FROM pedido p ${FILTRO}
     GROUP BY p.estado
     ORDER BY CASE p.estado WHEN 'En preparación' THEN 1 WHEN 'Despachado' THEN 2 ELSE 3 END`,
    [desde, hasta]
  );
  return r.rows;
}

async function porDia(desde, hasta) {
  const r = await pool.query(
    `SELECT to_char(${FECHA_CL}, 'YYYY-MM-DD') AS fecha,
            COUNT(*)::int AS pedidos, COALESCE(SUM(p.total), 0)::float8 AS total
     FROM pedido p ${FILTRO}
     GROUP BY ${FECHA_CL}
     ORDER BY ${FECHA_CL}`,
    [desde, hasta]
  );
  return r.rows;
}

async function topProductos(desde, hasta) {
  const r = await pool.query(
    `SELECT pr.codigo, pr.nombre, SUM(d.cantidad)::int AS unidades,
            SUM(d.cantidad * d.precio_unitario)::float8 AS total
     FROM detalle_pedido d
     JOIN pedido p ON p.id = d.pedido_id
     JOIN producto pr ON pr.id = d.producto_id
     ${FILTRO}
     GROUP BY pr.id
     ORDER BY unidades DESC, pr.nombre
     LIMIT 5`,
    [desde, hasta]
  );
  return r.rows;
}

async function stockCritico(umbral) {
    const r = await pool.query(
        `SELECT id, codigo, nombre, categoria, stock
         FROM producto
         WHERE stock <= $1
         ORDER BY stock ASC, nombre ASC`,
        [umbral]
    );
    return r.rows;
}

async function porCategoria() {
    const r = await pool.query(
        `SELECT categoria, COUNT(*)::int AS productos, COALESCE(SUM(stock),0)::int AS "stockTotal"
         FROM producto
         GROUP BY categoria
         ORDER BY categoria`
    );
    return r.rows;
}

module.exports = { resumen, unidadesVendidas, porEstado, porDia, topProductos, stockCritico, porCategoria };