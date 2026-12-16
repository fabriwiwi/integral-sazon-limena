const usuarioActual = obtenerUsuario();
if (usuarioActual) {
    window.location.replace(rutaSegunRol(usuarioActual.rol));
}

const formLogin = document.getElementById('form-login');
const inputUsuario = document.getElementById('input-usuario');
const inputClave = document.getElementById('input-clave');
const botonIngresar = document.getElementById('boton-ingresar');
const loginError = document.getElementById('login-error');

function mostrarError(mensaje) {
    loginError.textContent = mensaje;
    loginError.hidden = false;
}

formLogin.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    loginError.hidden = true;

    const usuario = inputUsuario.value.trim();
    const clave = inputClave.value;

    if (!usuario || !clave) {
        mostrarError('Ingresa tu usuario y tu contraseña');
        return;
    }

    botonIngresar.disabled = true;
    botonIngresar.textContent = 'Ingresando...';

    try {
        const respuesta = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ usuario, clave })
        });
        const datos = await respuesta.json();

        if (!respuesta.ok) {
            mostrarError(datos.error || 'No se pudo iniciar sesión');
            return;
        }

        guardarUsuario(datos.usuario);
        window.location.href = rutaSegunRol(datos.usuario.rol);
    } catch (error) {
        mostrarError('No hay conexión con el servidor. Inténtalo de nuevo.');
    } finally {
        botonIngresar.disabled = false;
        botonIngresar.textContent = 'Ingresar';
    }
});
