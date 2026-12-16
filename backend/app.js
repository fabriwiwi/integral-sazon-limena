const express = require('express');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');
const dotenv = require('dotenv');
dotenv.config({ quiet: true });

const { connectDB } = require('./src/config/db');
const { crearUsuariosIniciales } = require('./src/config/usuariosIniciales');
const authRoutes = require('./src/routes/auth.routes');
const cartaRoutes = require('./src/routes/carta.routes');
const pedidosRoutes = require('./src/routes/pedidos.routes');
const registrarEventosPedidos = require('./src/sockets/pedidos.socket');

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const port = process.env.PORT || 3000;

app.use(express.json());

app.use(express.static(path.resolve(__dirname, '../frontend')));

app.use('/api/auth', authRoutes);
app.use('/api/carta', cartaRoutes);
app.use('/api/pedidos', pedidosRoutes);

app.use((req, res) => {
    res.status(404).json({ error: 'Ruta no encontrada' });
});

app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({ error: 'El JSON enviado no es válido' });
    }
    console.error(err);
    res.status(500).json({ error: 'Error interno del servidor' });
});

registrarEventosPedidos(io);

connectDB()
    .then(crearUsuariosIniciales)
    .then(() => {
        server.listen(port, () =>
            console.log(`Servidor escuchando en: http://localhost:${port}`)
        );
    })
    .catch((error) => {
        console.error('Error al conectar con la Base de Datos:', error.message);
        process.exit(1);
    });
