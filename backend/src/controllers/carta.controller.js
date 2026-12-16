const { totalMesas, categorias, platos } = require('../data/restaurante');

function obtenerCarta(req, res) {
    res.status(200).json({ totalMesas, categorias, platos });
}

module.exports = { obtenerCarta };
