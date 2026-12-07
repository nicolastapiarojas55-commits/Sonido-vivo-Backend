const pool = require('../Database/db');

async function listarActivos() {
  const r = await pool.query(
    `SELECT id, nombre, direccion, latitud, longitud, horario, telefono, es_tienda
     FROM punto_retiro
     WHERE activo = TRUE
     ORDER BY es_tienda DESC, nombre`
  );
  return r.rows;
}
async function buscarActivoPorId(id) {
  const r = await pool.query(
    'SELECT id, nombre, direccion FROM punto_retiro WHERE id = $1 AND activo = TRUE',
    [id]
  );
  return r.rows[0] || null;
}

module.exports = { listarActivos, buscarActivoPorId };