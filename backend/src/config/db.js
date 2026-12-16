const { MongoClient } = require('mongodb');

const url = process.env.MONGO_URI || 'mongodb://localhost:27017';
const dbName = process.env.DB_NAME || 'sazon-limena';

const client = new MongoClient(url);
let db;

async function connectDB() {
    await client.connect();
    db = client.db(dbName);
    console.log(`Conexión exitosa con la Base de Datos: ${dbName}`);
}

function getUsuarios() {
    return db.collection('usuarios');
}

function getPedidos() {
    return db.collection('pedidos');
}

module.exports = { connectDB, getUsuarios, getPedidos };
