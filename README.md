# Sazón Limeña - Pedidos en tiempo real

Evaluación Integral Grupal - Programación Web II (2026-20)

Integrantes:
- Fabrizio Leandro Bastidas Lopez

Aplicación web para gestionar los pedidos de un restaurante en tiempo real. El mozo toma el pedido de una mesa y la cocina lo recibe al instante, sin recargar la página. Cuando el cocinero termina el pedido, al mozo le llega una notificación. La comunicación se hace con **Socket.IO** sobre Node.js y Express, y los usuarios y pedidos se guardan en **MongoDB Atlas**.

El restaurante es Sazón Limeña, el mismo de mi PA4, así que la carta, la paleta de colores y el logo son los de ese proyecto.

**Enlace de la aplicación:** https://integral-sazon-limena.onrender.com

> Render apaga las apps gratuitas después de 15 minutos sin uso. Si la página demora en abrir, hay que esperar unos 50 segundos la primera vez.

## Usuarios de prueba

| Rol | Usuario | Contraseña |
|---|---|---|
| Mozo | `mozo1` | `mozo123` |
| Mozo | `mozo2` | `mozo123` |
| Cocinero | `cocina1` | `cocina123` |

Se crean solos la primera vez que arranca el servidor, si la colección `usuarios` está vacía.

## Cómo probarla

1. Abrir el enlace en **dos pestañas** (la sesión se guarda por pestaña).
2. En la primera, entrar como `cocina1`. En la segunda, como `mozo1`.
3. Desde el mozo, elegir una mesa, agregar platos y presionar **Enviar a cocina**. El pedido aparece al instante en la columna **Nuevos** de la cocina.
4. En la cocina, presionar **Aceptar / En preparación** y luego **Listo para servir**. El mozo ve cómo cambia el estado y recibe el aviso "¡La mesa X está lista para servir!".
5. El mozo presiona **Marcar como servido** y el pedido sale de ambas pantallas.

Si se entra con `mozo2` en una tercera pestaña, solo ve sus pedidos, no los de `mozo1`.

## Tecnologías

- **Backend:** Node.js, Express 5, Socket.IO 4, driver oficial de MongoDB (`MongoClient`, sin Mongoose) y bcryptjs para las contraseñas.
- **Frontend:** HTML, CSS y JavaScript, sin frameworks.
- **Base de datos:** MongoDB Atlas.
- **Despliegue:** Render.

## Ejecutar en local

Requisitos: Node.js 18 o superior, y MongoDB en local o una URI de MongoDB Atlas.

1. Entrar a la carpeta del backend e instalar las dependencias:

   ```bash
   cd backend
   npm install
   ```

2. Crear un archivo `.env` dentro de `backend/` (se puede copiar `.envexample`):

   ```
   PORT=3000
   MONGO_URI=mongodb://localhost:27017
   DB_NAME=sazon-limena
   ```

   Si no se crea el `.env`, se usan esos mismos valores por defecto.

3. Levantar el servidor:

   ```bash
   npm start
   ```

   o en modo desarrollo (se reinicia con cada cambio):

   ```bash
   npm run dev
   ```

4. Abrir `http://localhost:3000`. El mismo servidor entrega el frontend, la API y Socket.IO, por eso no hace falta levantar nada más.

## Cómo funciona el tiempo real

Cuando un usuario entra a su vista, el navegador abre una conexión con Socket.IO y emite `unirse` con su id. El servidor busca al usuario en MongoDB y lo mete en una **sala** (room) según su rol:

- Los cocineros van a la sala `cocina`.
- Cada mozo va a su propia sala `mozo_<id>`.

Así cada mensaje le llega solo a quien le corresponde: un pedido nuevo le llega a la cocina, y el aviso de "listo" le llega únicamente al mozo que tomó ese pedido.

### Eventos de Socket.IO

| Evento | Quién lo emite | Quién lo recibe | Para qué |
|---|---|---|---|
| `unirse` | Cliente | Servidor | Identificarse y entrar a su sala |
| `nuevo_pedido` | Mozo | Servidor | Enviar un pedido (mesa, platos y nota) |
| `pedido_recibido` | Servidor | Cocina | Mostrar el pedido nuevo en el tablero |
| `cambiar_estado` | Cocina / Mozo | Servidor | Aceptar, terminar o marcar como servido |
| `pedido_actualizado` | Servidor | Cocina y el mozo del pedido | Actualizar el estado en las dos pantallas |
| `pedido_listo` | Servidor | Mozo del pedido | Notificación de que puede recoger el pedido |

`nuevo_pedido` y `cambiar_estado` usan **acknowledgements** de Socket.IO: el cliente manda una función junto al evento y el servidor la llama para responder si salió bien o qué error hubo. Además, el cliente usa `socket.timeout(5000)` para no quedarse esperando si el servidor no responde.

### Estados del pedido

`pendiente` → `en_preparacion` → `listo` → `servido`

El servidor revisa quién hace cada cambio: el cocinero solo puede aceptar y terminar pedidos, y el mozo solo puede marcar como servido un pedido suyo que ya esté listo. El rol se lee de MongoDB y no de lo que mande el navegador.

## API REST

Se usa para el login y para la carga inicial de cada pantalla. Todo lo que pasa después llega por Socket.IO.

| Método | Endpoint | Descripción |
|---|---|---|
| POST | `/api/auth/login` | Inicia sesión con `usuario` y `clave`. Devuelve el usuario y su rol |
| POST | `/api/auth/registro` | Registra un usuario nuevo con `nombre`, `usuario`, `clave` y `rol` (`mozo` o `cocinero`) |
| GET | `/api/carta` | Devuelve las mesas, las categorías y los platos |
| GET | `/api/pedidos` | Pedidos que aún no se han servido (vista de cocina) |
| GET | `/api/pedidos?mozoId=` | Pedidos activos de un mozo |

Body de ejemplo para registrar un usuario:

```json
{
  "nombre": "Ana Quispe",
  "usuario": "mozo3",
  "clave": "mozo123",
  "rol": "mozo"
}
```

## Base de datos

Base de datos `sazon-limena`, con dos colecciones:

- `usuarios`: `nombre`, `usuario` (índice único), `clave` (encriptada con bcrypt), `rol` y `creadoEn`.
- `pedidos`: `mesa`, `platos` (nombre, precio y cantidad), `nota`, `total`, `estado`, `mozo` (id y nombre), `creadoEn` y `actualizadoEn`.

La carta está en `backend/src/data/restaurante.js` porque no cambia durante el servicio. El nombre y el precio de cada plato se toman de ahí en el servidor, no de lo que manda el navegador.

## Estructura del proyecto

```
integral-fabrizio-bastidas/
├── backend/
│   ├── app.js                           Express + servidor HTTP + Socket.IO y arranque
│   ├── package.json
│   ├── .envexample                      Variables de entorno de ejemplo
│   └── src/
│       ├── config/
│       │   ├── db.js                    Conexión a MongoDB con MongoClient
│       │   └── usuariosIniciales.js     Crea los usuarios de prueba
│       ├── controllers/                 Lógica de cada endpoint REST
│       ├── data/restaurante.js          Carta y número de mesas
│       ├── middlewares/validaciones.js  Validación de login, registro y pedidos
│       ├── routes/                      Definición de rutas REST
│       ├── services/pedidos.service.js  Guardar, listar y cambiar el estado de pedidos
│       └── sockets/pedidos.socket.js    Eventos en tiempo real
├── frontend/
│   ├── index.html                       Login
│   ├── mozo.html                        Vista del mozo
│   ├── cocina.html                      Vista de la cocina
│   ├── css/                             base.css + un archivo por vista
│   ├── js/
│   │   ├── comun.js                     Sesión, conexión al socket y avisos
│   │   ├── login.js
│   │   ├── mozo.js
│   │   └── cocina.js
│   └── img/
└── README.md
```
