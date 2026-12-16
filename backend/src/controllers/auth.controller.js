const bcrypt = require('bcryptjs');
const { getUsuarios } = require('../config/db');

function armarUsuarioPublico(usuario) {
    return {
        id: usuario._id,
        nombre: usuario.nombre,
        usuario: usuario.usuario,
        rol: usuario.rol
    };
}

async function iniciarSesion(req, res) {
    try {
        const usuario = req.body.usuario.trim().toLowerCase();
        const encontrado = await getUsuarios().findOne({ usuario });

        const claveCorrecta = encontrado && await bcrypt.compare(req.body.clave, encontrado.clave);
        if (!claveCorrecta) {
            return res.status(401).json({ error: 'Usuario o contraseña incorrectos' });
        }

        res.status(200).json({
            mensaje: `Bienvenid@, ${encontrado.nombre}`,
            usuario: armarUsuarioPublico(encontrado)
        });
    } catch (error) {
        res.status(500).json({ error: 'Error al iniciar sesión' });
    }
}

async function registrarUsuario(req, res) {
    try {
        const nuevoUsuario = {
            nombre: req.body.nombre.trim(),
            usuario: req.body.usuario.trim().toLowerCase(),
            clave: await bcrypt.hash(req.body.clave, 10),
            rol: req.body.rol,
            creadoEn: new Date()
        };

        const result = await getUsuarios().insertOne(nuevoUsuario);
        res.status(201).json({
            mensaje: 'Usuario registrado correctamente',
            id: result.insertedId
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ error: 'Ese nombre de usuario ya existe' });
        }
        res.status(500).json({ error: 'Error al registrar el usuario' });
    }
}

module.exports = { iniciarSesion, registrarUsuario };
