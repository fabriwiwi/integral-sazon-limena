const usuario = exigirRol('mozo');

let socket = null;
let mesaSeleccionada = null;
let carta = { totalMesas: 0, categorias: [], platos: [] };
const cantidades = {};
const misPedidos = new Map();

const contenedorMesas = document.getElementById('mesas');
const contenedorCarta = document.getElementById('carta');
const formPedido = document.getElementById('form-pedido');
const inputNota = document.getElementById('input-nota');
const botonEnviar = document.getElementById('boton-enviar');
const resumenMesa = document.getElementById('resumen-mesa');
const resumenPlatos = document.getElementById('resumen-platos');
const resumenTotal = document.getElementById('resumen-total');
const listaPedidos = document.getElementById('lista-pedidos');
const sinPedidos = document.getElementById('sin-pedidos');
const contadorPedidos = document.getElementById('contador-pedidos');

if (usuario) {
    iniciar();
}

async function iniciar() {
    pintarCabecera(usuario);

    try {
        const respuesta = await fetch('/api/carta');
        carta = await respuesta.json();
    } catch (error) {
        contenedorCarta.innerHTML = '<p class="vacio">No se pudo cargar la carta. Recarga la página.</p>';
        return;
    }

    pintarMesas();
    pintarCarta();
    actualizarResumen();

    socket = conectarSocket(usuario, cargarMisPedidos);

    socket.on('pedido_actualizado', (pedido) => {
        actualizarPedido(pedido);
    });

    socket.on('pedido_listo', (pedido) => {
        mostrarAviso(`¡La mesa ${pedido.mesa} está lista para servir!`, 'exito');
        sonarAviso();
        resaltarPedido(pedido._id);
    });
}

async function cargarMisPedidos() {
    try {
        const respuesta = await fetch(`/api/pedidos?mozoId=${usuario.id}`);
        const pedidos = await respuesta.json();

        misPedidos.clear();
        pedidos.forEach((pedido) => misPedidos.set(pedido._id, pedido));
        pintarMisPedidos();
    } catch (error) {
        mostrarAviso('No se pudieron cargar tus pedidos', 'error');
    }
}

function pintarMesas() {
    let html = '';
    for (let numero = 1; numero <= carta.totalMesas; numero++) {
        html += `
            <button type="button" class="mesa" data-mesa="${numero}">
                <small>Mesa</small>
                <strong>${numero}</strong>
            </button>
        `;
    }
    contenedorMesas.innerHTML = html;
}

function pintarCarta() {
    contenedorCarta.innerHTML = carta.categorias.map((categoria) => `
        <h4 class="carta__categoria">${categoria}</h4>
        ${carta.platos
            .filter((plato) => plato.categoria === categoria)
            .map((plato) => {
                const cantidad = cantidades[plato.id] || 0;
                return `
                    <div class="plato ${cantidad > 0 ? 'plato--elegido' : ''}">
                        <div class="plato__info">
                            <span class="plato__nombre">${plato.nombre}</span>
                            <span class="plato__precio">${formatearPrecio(plato.precio)}</span>
                        </div>
                        <div class="cantidad">
                            <button type="button" data-plato="${plato.id}" data-cambio="-1" aria-label="Quitar ${plato.nombre}">−</button>
                            <span>${cantidad}</span>
                            <button type="button" data-plato="${plato.id}" data-cambio="1" aria-label="Agregar ${plato.nombre}">+</button>
                        </div>
                    </div>
                `;
            })
            .join('')}
    `).join('');
}

function actualizarResumen() {
    let totalPlatos = 0;
    let totalPrecio = 0;

    carta.platos.forEach((plato) => {
        const cantidad = cantidades[plato.id] || 0;
        totalPlatos += cantidad;
        totalPrecio += cantidad * plato.precio;
    });

    resumenMesa.textContent = mesaSeleccionada ? `Mesa ${mesaSeleccionada}` : 'Sin mesa';
    resumenPlatos.textContent = `${totalPlatos} ${totalPlatos === 1 ? 'plato' : 'platos'}`;
    resumenTotal.textContent = formatearPrecio(totalPrecio);
}

contenedorMesas.addEventListener('click', (evento) => {
    const boton = evento.target.closest('.mesa');
    if (!boton) return;

    mesaSeleccionada = Number(boton.dataset.mesa);
    contenedorMesas.querySelectorAll('.mesa').forEach((mesa) => {
        mesa.classList.toggle('mesa--seleccionada', mesa === boton);
    });
    actualizarResumen();
});

contenedorCarta.addEventListener('click', (evento) => {
    const boton = evento.target.closest('button[data-plato]');
    if (!boton) return;

    const idPlato = Number(boton.dataset.plato);
    const nuevaCantidad = (cantidades[idPlato] || 0) + Number(boton.dataset.cambio);
    cantidades[idPlato] = Math.min(Math.max(nuevaCantidad, 0), 20);

    pintarCarta();
    actualizarResumen();
});

formPedido.addEventListener('submit', (evento) => {
    evento.preventDefault();

    const platos = Object.entries(cantidades)
        .filter(([, cantidad]) => cantidad > 0)
        .map(([id, cantidad]) => ({ id: Number(id), cantidad }));

    if (!mesaSeleccionada) {
        mostrarAviso('Primero elige la mesa', 'error');
        return;
    }
    if (platos.length === 0) {
        mostrarAviso('Agrega al menos un plato', 'error');
        return;
    }
    if (!socket || !socket.connected) {
        mostrarAviso('No hay conexión con el servidor. Espera a que se reconecte.', 'error');
        return;
    }

    const datosPedido = {
        mesa: mesaSeleccionada,
        platos,
        nota: inputNota.value.trim()
    };

    botonEnviar.disabled = true;

    socket.timeout(5000).emit('nuevo_pedido', datosPedido, (errorTiempo, respuesta) => {
        botonEnviar.disabled = false;

        if (errorTiempo) {
            mostrarAviso('El servidor no respondió. Revisa tu conexión.', 'error');
            return;
        }
        if (!respuesta.ok) {
            mostrarAviso(respuesta.error, 'error');
            return;
        }

        mostrarAviso(`Pedido de la mesa ${datosPedido.mesa} enviado a cocina`, 'exito');
        limpiarFormulario();
    });
});

function limpiarFormulario() {
    mesaSeleccionada = null;
    Object.keys(cantidades).forEach((id) => delete cantidades[id]);
    inputNota.value = '';
    contenedorMesas.querySelectorAll('.mesa').forEach((mesa) => mesa.classList.remove('mesa--seleccionada'));
    pintarCarta();
    actualizarResumen();
}

function actualizarPedido(pedido) {
    if (pedido.estado === 'servido') {
        misPedidos.delete(pedido._id);
    } else {
        misPedidos.set(pedido._id, pedido);
    }
    pintarMisPedidos();
}

function pintarMisPedidos() {
    const pedidos = [...misPedidos.values()].sort((a, b) => {
        if (a.estado === 'listo' && b.estado !== 'listo') return -1;
        if (b.estado === 'listo' && a.estado !== 'listo') return 1;
        return new Date(b.creadoEn) - new Date(a.creadoEn);
    });

    contadorPedidos.textContent = pedidos.length;
    sinPedidos.hidden = pedidos.length > 0;
    listaPedidos.innerHTML = pedidos.map(crearTarjetaPedido).join('');
}

function crearTarjetaPedido(pedido) {
    const pasos = ['pendiente', 'en_preparacion', 'listo'];
    const pasoActual = pasos.indexOf(pedido.estado);

    const progreso = pasos.map((paso, indice) => `
        <li class="${indice <= pasoActual ? 'progreso__paso--hecho' : ''}">${ESTADOS[paso]}</li>
    `).join('');

    const platos = pedido.platos.map((plato) => `
        <li><strong>${plato.cantidad}×</strong>${plato.nombre}</li>
    `).join('');

    const botonServir = pedido.estado === 'listo'
        ? `<button class="boton boton--exito boton--ancho" data-servir="${pedido._id}">Marcar como servido</button>`
        : '';

    return `
        <article class="pedido-mozo pedido-mozo--${pedido.estado}" data-id="${pedido._id}">
            <div class="pedido-mozo__cabecera">
                <h3>Mesa ${pedido.mesa}</h3>
                <span class="estado estado--${pedido.estado}">${ESTADOS[pedido.estado]}</span>
            </div>
            <p class="pedido-mozo__meta">Enviado a las ${formatearHora(pedido.creadoEn)} · ${formatearPrecio(pedido.total)}</p>
            <ul class="pedido-mozo__platos">${platos}</ul>
            <ol class="progreso">${progreso}</ol>
            ${botonServir}
        </article>
    `;
}

function resaltarPedido(idPedido) {
    const tarjeta = listaPedidos.querySelector(`[data-id="${idPedido}"]`);
    if (tarjeta) {
        tarjeta.classList.add('pedido-mozo--resaltado');
        tarjeta.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
}

listaPedidos.addEventListener('click', (evento) => {
    const boton = evento.target.closest('button[data-servir]');
    if (!boton) return;

    boton.disabled = true;
    socket.timeout(5000).emit('cambiar_estado', { pedidoId: boton.dataset.servir, estado: 'servido' }, (errorTiempo, respuesta) => {
        if (errorTiempo || !respuesta.ok) {
            boton.disabled = false;
            mostrarAviso(errorTiempo ? 'El servidor no respondió' : respuesta.error, 'error');
        }
    });
});
