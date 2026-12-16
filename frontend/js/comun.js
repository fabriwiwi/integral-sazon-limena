
const ESTADOS = {
    pendiente: 'Nuevo',
    en_preparacion: 'En preparación',
    listo: 'Listo para servir',
    servido: 'Servido'
};

function obtenerUsuario() {
    const guardado = sessionStorage.getItem('usuario');
    return guardado ? JSON.parse(guardado) : null;
}

function guardarUsuario(usuario) {
    sessionStorage.setItem('usuario', JSON.stringify(usuario));
}

function cerrarSesion() {
    sessionStorage.removeItem('usuario');
    window.location.href = '/';
}

function rutaSegunRol(rol) {
    return rol === 'cocinero' ? '/cocina.html' : '/mozo.html';
}

function exigirRol(rol) {
    const usuario = obtenerUsuario();
    if (!usuario) {
        window.location.replace('/');
        return null;
    }
    if (usuario.rol !== rol) {
        window.location.replace(rutaSegunRol(usuario.rol));
        return null;
    }
    return usuario;
}

function pintarCabecera(usuario) {
    document.getElementById('usuario-nombre').textContent = usuario.nombre;
    document.getElementById('boton-salir').addEventListener('click', cerrarSesion);
}

function conectarSocket(usuario, alConectar) {
    const socket = io();
    const punto = document.getElementById('estado-punto');
    const texto = document.getElementById('estado-texto');

    socket.on('connect', () => {
        socket.emit('unirse', usuario.id, (respuesta) => {
            if (!respuesta.ok) {
                alert(respuesta.error + '. Vuelve a iniciar sesión.');
                cerrarSesion();
                return;
            }
            punto.className = 'conexion__punto conexion__punto--conectado';
            texto.textContent = 'En tiempo real';
            alConectar();
        });
    });

    socket.on('disconnect', () => {
        punto.className = 'conexion__punto conexion__punto--desconectado';
        texto.textContent = 'Desconectado';
    });

    return socket;
}

function mostrarAviso(mensaje, tipo = 'info') {
    const contenedor = document.getElementById('avisos');
    const aviso = document.createElement('div');
    aviso.className = `aviso aviso--${tipo}`;
    aviso.textContent = mensaje;
    contenedor.appendChild(aviso);

    setTimeout(() => {
        aviso.classList.add('aviso--saliendo');
        setTimeout(() => aviso.remove(), 300);
    }, 4500);
}

let contextoAudio = null;

function sonarAviso() {
    try {
        contextoAudio = contextoAudio || new AudioContext();
        const oscilador = contextoAudio.createOscillator();
        const volumen = contextoAudio.createGain();

        oscilador.frequency.value = 880;
        volumen.gain.setValueAtTime(0.2, contextoAudio.currentTime);
        volumen.gain.exponentialRampToValueAtTime(0.001, contextoAudio.currentTime + 0.6);

        oscilador.connect(volumen);
        volumen.connect(contextoAudio.destination);
        oscilador.start();
        oscilador.stop(contextoAudio.currentTime + 0.6);
    } catch (error) {}
}

function formatearPrecio(monto) {
    return `S/ ${monto.toFixed(2)}`;
}

function formatearHora(fecha) {
    return new Date(fecha).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
}

function minutosDesde(fecha) {
    const minutos = Math.floor((Date.now() - new Date(fecha).getTime()) / 60000);
    return minutos < 1 ? 'recién' : `hace ${minutos} min`;
}

function escaparHTML(texto) {
    const div = document.createElement('div');
    div.textContent = texto;
    return div.innerHTML;
}
