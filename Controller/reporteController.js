const service = require('../Service/reporteService');

function responderError(res, e) {
  if (e.status) return res.status(e.status).json({ error: e.mensaje });
  console.error(e);
  res.status(500).json({ error: 'Error interno del servidor' });
}

async function ventas(req, res) {
  try { res.json(await service.ventas(req.query)); }
  catch (e) { responderError(res, e); }
}

async function stockCritico(req, res) {
  try { res.json(await service.stockCritico(req.query)); }
  catch (e) { responderError(res, e); }
}
async function categorias(req, res) {
  try { res.json(await service.categorias()); }
  catch (e) { responderError(res, e); }
}

module.exports = { ventas, stockCritico, categorias };