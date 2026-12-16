const totalMesas = 12;

const categorias = ['Entradas', 'Marinos', 'Criollos', 'Postres', 'Bebidas'];

const platos = [
    { id: 1, nombre: 'Causa limeña de pollo', categoria: 'Entradas', precio: 26 },
    { id: 2, nombre: 'Papa a la huancaína', categoria: 'Entradas', precio: 19 },
    { id: 3, nombre: 'Anticuchos de corazón', categoria: 'Entradas', precio: 32 },
    { id: 4, nombre: 'Ceviche clásico', categoria: 'Marinos', precio: 42 },
    { id: 5, nombre: 'Ceviche con chicharrón de calamar', categoria: 'Marinos', precio: 49 },
    { id: 6, nombre: 'Conchitas a la parmesana', categoria: 'Marinos', precio: 38 },
    { id: 7, nombre: 'Arroz con mariscos', categoria: 'Marinos', precio: 46 },
    { id: 8, nombre: 'Lomo saltado', categoria: 'Criollos', precio: 48 },
    { id: 9, nombre: 'Adobo arequipeño', categoria: 'Criollos', precio: 44 },
    { id: 10, nombre: 'Suspiro a la limeña', categoria: 'Postres', precio: 18 },
    { id: 11, nombre: 'Arroz con leche', categoria: 'Postres', precio: 15 },
    { id: 12, nombre: 'Churros con manjar blanco', categoria: 'Postres', precio: 16 },
    { id: 13, nombre: 'Pisco sour', categoria: 'Bebidas', precio: 28 },
    { id: 14, nombre: 'Chilcano de maracuyá', categoria: 'Bebidas', precio: 26 }
];

function buscarPlato(id) {
    return platos.find((plato) => plato.id === id);
}

module.exports = { totalMesas, categorias, platos, buscarPlato };
