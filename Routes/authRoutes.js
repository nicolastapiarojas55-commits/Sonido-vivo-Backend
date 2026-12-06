const express = require('express');
const router = express.Router();
const authController = require('../Controller/authController');
const { verificarToken } = require('../Utils/authMiddleware');

router.post('/registro', authController.registrar);
router.post('/login', authController.login);
router.post('/refresh', authController.refresh);
router.post('/logout', authController.logout);
router.get('/me', verificarToken, authController.me);

module.exports = router;