const { ObjectId } = require('mongodb');
const { getPedidos } = require('../config/db');
const { buscarPlato } = require('../data/restaurante');

// Estados: pendiente -> en_preparacion -> listo -> servido
const cambiosPermitidos = {
    cocinero: { pendiente: 'en_preparacion', en_preparacion: 'listo' },
    mozo: { listo: 'servido' }
};

function armarPedido(datos, mozo) {
    // El nombre y el precio salen de la carta del servidor, no del navegador
    const platos = datos.platos.map((item) => {
        const plato = buscarPlato(item.id);
        return {
            id: plato.id,
            nombre: plato.nombre,
            precio: plato.precio,
            cantidad: item.cantidad
        };
    });

    const total = platos.reduce((suma, plato) => suma + plato.precio * plato.cantidad, 0);

    return {
        mesa: datos.mesa,
        platos,
        nota: (datos.nota || '').trim(),
        total,
        estado: 'pendiente',
        mozo: { id: mozo.id, nombre: mozo.nombre },
        creadoEn: new Date(),
        actualizadoEn: new Date()
    };
}

async function guardarPedido(datos, mozo) {
    const pedido = armarPedido(datos, mozo);
    const result = await getPedidos().insertOne(pedido);
    return { _id: result.insertedId, ...pedido };
}

async function listarPedidosActivos(mozoId) {
    const filtro = { estado: { $ne: 'servido' } };
    if (mozoId) {
        filtro['mozo.id'] = mozoId;
    }
    return getPedidos().find(filtro).sort({ creadoEn: 1 }).toArray();
}

async function cambiarEstado(pedidoId, nuevoEstado, usuario) {
    if (!ObjectId.isValid(pedidoId)) {
        throw new Error('El pedido no es válido');
    }

    const pedido = await getPedidos().findOne({ _id: new ObjectId(pedidoId) });
    if (!pedido) {
        throw new Error('El pedido no existe');
    }

    const siguienteEstado = cambiosPermitidos[usuario.rol]?.[pedido.estado];
    if (siguienteEstado !== nuevoEstado) {
        throw new Error('No puedes hacer ese cambio de estado');
    }
    if (usuario.rol === 'mozo' && pedido.mozo.id !== usuario.id) {
        throw new Error('Solo el mozo que tomó el pedido puede marcarlo como servido');
    }

    const actualizado = await getPedidos().findOneAndUpdate(
        { _id: pedido._id, estado: pedido.estado },
        { $set: { estado: nuevoEstado, actualizadoEn: new Date() } },
        { returnDocument: 'after' }
    );
    if (!actualizado) {
        throw new Error('El pedido ya fue actualizado por otra persona');
    }
    return actualizado;
}

module.exports = { guardarPedido, listarPedidosActivos, cambiarEstado };
