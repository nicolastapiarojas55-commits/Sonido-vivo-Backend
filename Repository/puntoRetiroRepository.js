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

module.exports = { listarActivos };