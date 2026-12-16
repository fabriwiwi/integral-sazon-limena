const { listarPedidosActivos } = require('../services/pedidos.service');

async function listarPedidos(req, res) {
    try {
        const pedidos = await listarPedidosActivos(req.query.mozoId);
        res.status(200).json(pedidos);
    } catch (error) {
        res.status(500).json({ error: 'Error al obtener los pedidos' });
    }
}

module.exports = { listarPedidos };
