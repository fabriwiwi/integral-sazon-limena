const bcrypt = require('bcryptjs');
const { getUsuarios } = require('./db');

const usuariosDePrueba = [
    { nombre: 'Carlos Ríos', usuario: 'mozo1', clave: 'mozo123', rol: 'mozo' },
    { nombre: 'Lucía Torres', usuario: 'mozo2', clave: 'mozo123', rol: 'mozo' },
    { nombre: 'Jorge Huamán', usuario: 'cocina1', clave: 'cocina123', rol: 'cocinero' }
];

async function crearUsuariosIniciales() {
    await getUsuarios().createIndex({ usuario: 1 }, { unique: true });

    const cantidad = await getUsuarios().countDocuments();
    if (cantidad > 0) {
        return;
    }

    const usuarios = await Promise.all(
        usuariosDePrueba.map(async (usuario) => ({
            nombre: usuario.nombre,
            usuario: usuario.usuario,
            clave: await bcrypt.hash(usuario.clave, 10),
            rol: usuario.rol,
            creadoEn: new Date()
        }))
    );

    await getUsuarios().insertMany(usuarios);
    console.log(`Se crearon ${usuarios.length} usuarios de prueba`);
}

module.exports = { crearUsuariosIniciales };
