const { ObjectId } = require('mongodb');
const { totalMesas, buscarPlato } = require('../data/restaurante');

const roles = ['mozo', 'cocinero'];

function esTexto(valor) {
    return typeof valor === 'string' && valor.trim() !== '';
}

function validarLogin(req, res, next) {
    const { usuario, clave } = req.body || {};

    if (!esTexto(usuario) || !esTexto(clave)) {
        return res.status(400).json({ error: 'Ingresa tu usuario y tu contraseña' });
    }
    next();
}

function validarRegistro(req, res, next) {
    const { nombre, usuario, clave, rol } = req.body || {};
    const errores = [];

    if (!esTexto(nombre)) {
        errores.push('El nombre es obligatorio');
    }
    if (!esTexto(usuario) || /\s/.test(usuario.trim())) {
        errores.push('El usuario es obligatorio y no debe tener espacios');
    }
    if (!esTexto(clave) || clave.length < 6) {
        errores.push('La contraseña debe tener al menos 6 caracteres');
    }
    if (!roles.includes(rol)) {
        errores.push('El rol debe ser "mozo" o "cocinero"');
    }

    if (errores.length > 0) {
        return res.status(400).json({ errores });
    }
    next();
}

function validarMozoId(req, res, next) {
    const { mozoId } = req.query;
    if (mozoId && !ObjectId.isValid(mozoId)) {
        return res.status(400).json({ error: 'El id del mozo no tiene un formato válido' });
    }
    next();
}

function validarPedido(datos) {
    const { mesa, platos, nota } = datos || {};
    const errores = [];

    if (!Number.isInteger(mesa) || mesa < 1 || mesa > totalMesas) {
        errores.push(`Selecciona una mesa entre 1 y ${totalMesas}`);
    }
    if (!Array.isArray(platos) || platos.length === 0) {
        errores.push('Agrega al menos un plato al pedido');
    } else {
        const platoInvalido = platos.some((item) =>
            !buscarPlato(item.id) || !Number.isInteger(item.cantidad) || item.cantidad < 1 || item.cantidad > 20
        );
        if (platoInvalido) {
            errores.push('Hay platos o cantidades que no son válidos');
        }
    }
    if (nota !== undefined && (typeof nota !== 'string' || nota.length > 200)) {
        errores.push('La nota debe ser texto de máximo 200 caracteres');
    }

    return errores;
}

module.exports = { validarLogin, validarRegistro, validarMozoId, validarPedido };
