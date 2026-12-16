const express = require('express');
const router = express.Router();
const controller = require('../controllers/auth.controller');
const { validarLogin, validarRegistro } = require('../middlewares/validaciones');

router.post('/login', validarLogin, controller.iniciarSesion);
router.post('/registro', validarRegistro, controller.registrarUsuario);

module.exports = router;
