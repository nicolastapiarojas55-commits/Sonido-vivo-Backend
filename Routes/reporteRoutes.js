const router = require('express').Router();
const { verificarToken, soloRol } = require('../Utils/authMiddleware');
const controller = require('../Controller/reporteController');
router.get('/categorias', verificarToken, soloRol('Administrador', 'Vendedor'), controller.categorias);
router.get('/ventas', verificarToken, soloRol('Administrador'), controller.ventas);
router.get('/stock-critico', verificarToken, soloRol('Administrador', 'Vendedor'), controller.stockCritico);

module.exports = router;