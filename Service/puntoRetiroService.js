const repo = require('../Repository/puntoRetiroRepository');

async function listar() {
  return await repo.listarActivos();
}

module.exports = { listar };