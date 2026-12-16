const usuario = exigirRol('cocinero');

let socket = null;
const pedidos = new Map();
const pedidosNuevos = new Set();

const acciones = {
    pendiente: { texto: 'Aceptar / En preparación', siguiente: 'en_preparacion', clase: 'boton--primario' },
    en_preparacion: { texto: 'Listo para servir', siguiente: 'listo', clase: 'boton--exito' }
};

const columnas = ['pendiente', 'en_preparacion', 'listo'];

if (usuario) {
    iniciar();
}

function iniciar() {
    pintarCabecera(usuario);
    pintarTablero();

    socket = conectarSocket(usuario, cargarPedidos);

    socket.on('pedido_recibido', (pedido) => {
        pedidos.set(pedido._id, pedido);
        pedidosNuevos.add(pedido._id);
        pintarTablero();

        mostrarAviso(`Nuevo pedido: Mesa ${pedido.mesa} (${pedido.mozo.nombre})`);
        sonarAviso();
    });

    socket.on('pedido_actualizado', (pedido) => {
        if (pedido.estado === 'servido') {
            pedidos.delete(pedido._id);
        } else {
            pedidos.set(pedido._id, pedido);
        }
        pintarTablero();
    });

    setInterval(pintarTablero, 30000);
}

async function cargarPedidos() {
    try {
        const respuesta = await fetch('/api/pedidos');
        const lista = await respuesta.json();

        pedidos.clear();
        lista.forEach((pedido) => pedidos.set(pedido._id, pedido));
        pintarTablero();
    } catch (error) {
        mostrarAviso('No se pudieron cargar los pedidos', 'error');
    }
}

function pintarTablero() {
    columnas.forEach((estado) => {
        const lista = [...pedidos.values()]
            .filter((pedido) => pedido.estado === estado)
            .sort((a, b) => new Date(a.creadoEn) - new Date(b.creadoEn));

        document.getElementById(`contador-${estado}`).textContent = lista.length;
        document.getElementById(`lista-${estado}`).innerHTML = lista.length > 0
            ? lista.map(crearComanda).join('')
            : '<p class="vacio">Sin pedidos</p>';
    });

    pedidosNuevos.clear();
}

function crearComanda(pedido) {
    const platos = pedido.platos.map((plato) => `
        <li><strong>${plato.cantidad}×</strong>${plato.nombre}</li>
    `).join('');

    const nota = pedido.nota
        ? `<p class="comanda__nota"><strong>Nota:</strong> ${escaparHTML(pedido.nota)}</p>`
        : '';

    const accion = acciones[pedido.estado];
    const pie = accion
        ? `<button class="boton ${accion.clase} boton--ancho" data-pedido="${pedido._id}" data-estado="${accion.siguiente}">${accion.texto}</button>`
        : '<p class="comanda__esperando">Se avisó al mozo. Esperando que lo recoja.</p>';

    const claseNueva = pedidosNuevos.has(pedido._id) ? 'comanda--nueva' : '';

    return `
        <article class="comanda ${claseNueva}">
            <header class="comanda__cabecera">
                <h3>Mesa ${pedido.mesa}</h3>
                <span class="comanda__hora">${formatearHora(pedido.creadoEn)} · ${minutosDesde(pedido.creadoEn)}</span>
            </header>
            <p class="comanda__mozo">Mozo: ${escaparHTML(pedido.mozo.nombre)}</p>
            <ul class="comanda__platos">${platos}</ul>
            ${nota}
            ${pie}
        </article>
    `;
}

document.querySelector('.tablero').addEventListener('click', (evento) => {
    const boton = evento.target.closest('button[data-pedido]');
    if (!boton) return;

    if (!socket || !socket.connected) {
        mostrarAviso('No hay conexión con el servidor', 'error');
        return;
    }

    boton.disabled = true;
    const datos = { pedidoId: boton.dataset.pedido, estado: boton.dataset.estado };

    socket.timeout(5000).emit('cambiar_estado', datos, (errorTiempo, respuesta) => {
        if (errorTiempo || !respuesta.ok) {
            boton.disabled = false;
            mostrarAviso(errorTiempo ? 'El servidor no respondió' : respuesta.error, 'error');
        }
    });
});
