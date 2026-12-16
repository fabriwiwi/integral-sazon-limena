const express = require('express');
const router = express.Router();
const controller = require('../controllers/pedidos.controller');
const { validarMozoId } = require('../middlewares/validaciones');

router.get('/', validarMozoId, controller.listarPedidos);

module.exports = router;
