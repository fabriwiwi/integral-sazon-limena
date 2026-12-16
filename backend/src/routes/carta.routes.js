const express = require('express');
const router = express.Router();
const controller = require('../controllers/carta.controller');

router.get('/', controller.obtenerCarta);

module.exports = router;
