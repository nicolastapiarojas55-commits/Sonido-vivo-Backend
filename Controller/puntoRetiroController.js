const service = require('../Service/puntoRetiroService');

async function listar(req, res) {
  try {
    res.status(200).json(await service.listar());
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Error al obtener los puntos de retiro' });
  }
}

module.exports = { listar };