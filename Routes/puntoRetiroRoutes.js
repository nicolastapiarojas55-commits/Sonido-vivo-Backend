const express = require('express');
const router = express.Router();
const controller = require('../Controller/puntoRetiroController');

router.get('/', controller.listar);

module.exports = router;