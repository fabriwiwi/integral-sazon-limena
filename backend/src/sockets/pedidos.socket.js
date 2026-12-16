const { ObjectId } = require('mongodb');
const { getUsuarios } = require('../config/db');
const { validarPedido } = require('../middlewares/validaciones');
const { guardarPedido, cambiarEstado } = require('../services/pedidos.service');

// Salas: "cocina" para todos los cocineros y "mozo_<id>" para cada mozo
const SALA_COCINA = 'cocina';

function salaDelMozo(mozoId) {
    return `mozo_${mozoId}`;
}

function responderSiExiste(responder, respuesta) {
    if (typeof responder === 'function') {
        responder(respuesta);
    }
}

function registrarEventosPedidos(io) {
    io.on('connection', (socket) => {
        console.log('Nuevo usuario conectado:', socket.id);

        socket.on('unirse', async (usuarioId, responder) => {
            try {
                if (!ObjectId.isValid(usuarioId)) {
                    return responderSiExiste(responder, { ok: false, error: 'Usuario no válido' });
                }

                // El rol se lee de MongoDB, no de lo que mande el navegador
                const usuario = await getUsuarios().findOne({ _id: new ObjectId(usuarioId) });
                if (!usuario) {
                    return responderSiExiste(responder, { ok: false, error: 'Usuario no encontrado' });
                }

                socket.data.usuario = {
                    id: usuario._id.toString(),
                    nombre: usuario.nombre,
                    rol: usuario.rol
                };

                const sala = usuario.rol === 'cocinero' ? SALA_COCINA : salaDelMozo(socket.data.usuario.id);
                socket.join(sala);
                console.log(`${usuario.nombre} (${usuario.rol}) se unió a la sala ${sala}`);

                responderSiExiste(responder, { ok: true });
            } catch (error) {
                responderSiExiste(responder, { ok: false, error: 'No se pudo identificar al usuario' });
            }
        });

        socket.on('nuevo_pedido', async (datos, responder) => {
            const usuario = socket.data.usuario;
            if (!usuario || usuario.rol !== 'mozo') {
                return responderSiExiste(responder, { ok: false, error: 'Solo un mozo puede tomar pedidos' });
            }

            const errores = validarPedido(datos);
            if (errores.length > 0) {
                return responderSiExiste(responder, { ok: false, error: errores.join('. ') });
            }

            try {
                const pedido = await guardarPedido(datos, usuario);

                io.to(SALA_COCINA).emit('pedido_recibido', pedido);
                io.to(salaDelMozo(usuario.id)).emit('pedido_actualizado', pedido);

                responderSiExiste(responder, { ok: true, pedido });
            } catch (error) {
                responderSiExiste(responder, { ok: false, error: 'No se pudo guardar el pedido' });
            }
        });

        socket.on('cambiar_estado', async (datos, responder) => {
            const usuario = socket.data.usuario;
            if (!usuario) {
                return responderSiExiste(responder, { ok: false, error: 'Primero debes iniciar sesión' });
            }

            try {
                const pedido = await cambiarEstado(datos?.pedidoId, datos?.estado, usuario);
                const salaMozo = salaDelMozo(pedido.mozo.id);

                io.to(SALA_COCINA).to(salaMozo).emit('pedido_actualizado', pedido);

                if (pedido.estado === 'listo') {
                    io.to(salaMozo).emit('pedido_listo', pedido);
                }

                responderSiExiste(responder, { ok: true, pedido });
            } catch (error) {
                responderSiExiste(responder, { ok: false, error: error.message });
            }
        });

        socket.on('disconnect', () => {
            console.log('Usuario desconectado:', socket.id);
        });
    });
}

module.exports = registrarEventosPedidos;
