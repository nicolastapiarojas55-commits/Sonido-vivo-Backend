# Sonido Vivo – Backend

## Repositorio del frontend
Frontend de Sonido Vivo: https://github.com/CodedbyMeTheGreatest/tienda-sonido-vivo

## Nombre del Equipo
Jelico

## Integrantes
- Jean Lefiman (je.lefiman@duocuc.cl)
- Felix Rojas (fn.rojas@duocuc.cl)
- Corina Urrutia (cor.urrutia@duocuc.cl)

Responsabilidades: 
- Felix: esquema de tablas, estructura de capas, lógica y endpoints del crud para usuarios.
- Corina: login y listar usuarios, autenticación y sesiones, archivos de inicialización, configuración de CORS y despliegue/integración de seguridad con Cookies HttpOnly y Redis.
- Jean: registro de usuario, conexión frontend-backend.

## Caso
Tienda Sonido Vivo, una tienda de instrumentos musicales, equipos de sonido y accesorios en Viña del Mar. Este backend expone una API REST en Node.js y Express respaldada por PostgreSQL (Amazon RDS) y Redis para  la gestión completa de autenticación, perfil de usuario, catálogo, inventario, pedidos, ubicaciones/puntos de retiro y reportes ejecutivo.

## Estructura del proyecto
```text
Sonido-vivo-Backend/
├── config/
│   └── redis.js
├── constants/
│   ├── pedido.constants.js
│   └── usuario.constants.js
├── Controller/
│   ├── authController.js
│   ├── catalogoController.js
│   ├── pedidoController.js
│   ├── productoController.js
│   ├── puntoRetiroController.js
│   ├── reporteController.js
│   ├── ubicacionController.js
│   └── usuarioController.js
├── Database/
│   ├── db.js
│   ├── init.sql
│   ├── initDB.js
│   └── seed.sql
├── Docs/
│   └── swagger.js
├── Dto/
│   ├── producto.dto.js
│   └── usuario.dto.js
├── Model/
│   └── usuarioModel.js
├── Repository/
│   ├── catalogoRepository.js
│   ├── pedidoRepository.js
│   ├── productoRepository.js
│   ├── puntoRetiroRepository.js
│   ├── reporteRepository.js
│   ├── ubicacionRepository.js
│   └── usuarioRepository.js
├── Routes/
│   ├── authRoutes.js
│   ├── catalogoRoutes.js
│   ├── pedidoRoutes.js
│   ├── productoRoutes.js
│   ├── puntoRetiroRoutes.js
│   ├── reporteRoutes.js
│   ├── ubicacionRoutes.js
│   └── usuarioRoutes.js
├── Service/
│   ├── authService.js
│   ├── catalogoService.js
│   ├── pedidoService.js
│   ├── productoService.js
│   ├── puntoRetiroService.js
│   ├── reporteService.js
│   ├── ubicacionService.js
│   └── usuarioService.js
├── Utils/
│   ├── authMiddleware.js
│   ├── tokens.js
│   └── validadores.js
├── .gitignore
├── env.example
├── package-lock.json
├── package.json
├── README.md
└── server.js
```
**Flujo de arquitectura:**
`Ruta → Controller (estado HTTP y cookies) → Service (reglas de negocio) → Repository (SQL) → PostgreSQL / Redis`

## Tecnologías y sus versiones
- **Node.js + Express** -> 22 + ^5.3.0
- **PostgreSQL** en Amazon RDS, ejecutado desde una instancia EC2
- **Redis** (almacenamiento en memoria para Refresh Tokens y revocación de sesiones)
- **pg, bcryptjs, jose, swagger-ui-express** -> ^8.23.1, ^3.0.3, ^6.2.17, ^5.0.1

## Base de datos
Diagrama entidad-relación: <img width="4245" height="1980" alt="DIAGRAMA ENTIDAD RELACION BACKEND TIENDA PRODUCTOS(1)" src="https://github.com/user-attachments/assets/f5dc083b-dbce-41aa-9246-5baec2f2b574" />

Tablas implementadas: `usuario`, `cliente`, `admin`, `region`, `comuna`, `producto`, `categoria`, `pedido`, `detalle_pedido` y `punto_retiro`. `cliente` y `admin` se relacionan 1 a 1 con `usuario`. `run` y `email` son únicos y `tipo` solo admite `Administrador`, `Vendedor` o `Cliente`. Eliminar un usuario lo desactiva (`activo = false`) y revoca sus sesiones activas en Redis.

`init.sql` y `seed.sql` se ejecutan al iniciar el servidor, sin duplicar datos.

## API y Swagger
Documentación interactiva disponible (Swagger) en: `http://[IP-EC2]:3000/api-docs`. (o `http://localhost:3000/api-docs` en local). Prefijo base: `/api/v1`.

| Módulo | Ruta | Acceso |
| --- | --- | --- |
| Autenticación | `POST /auth/registro`, `POST /auth/login` | Público |
| Autenticación | `POST /auth/refresh` | Público (cookie `refresh_token` válida en Redis) |
| Autenticación | `GET /auth/me`, `POST /auth/logout` | Autenticado |
| Perfil | `GET /usuarios/me`, `PUT /usuarios/me`, `PATCH /usuarios/me/password` | Usuario autenticado (datos propios) |
| Usuarios | `GET /usuarios`, `POST /usuarios`, `DELETE /usuarios/:id`, `PATCH /usuarios/:id/activar` | Solo Administrador |
| Usuarios | `GET /usuarios/:id`, `PUT /usuarios/:id` | El propio usuario o Administrador |
| Productos | `GET /productos`, `GET /productos/:id` | Público |
| Productos | `POST /productos`, `PUT /productos/:id`, `DELETE /productos/:id` | Solo Administrador |
| Productos | `PATCH /productos/:id/stock` | Administrador o Vendedor |
| Catálogo | `GET /catalogo/marcas`, `GET /catalogo/modelos`, `GET /catalogo/categorias` | Público |
| Ubicaciones | `GET /ubicaciones/regiones`, `GET /ubicaciones/comunas`, `GET /puntos-retiro` | Público |
| Pedidos | `GET /pedidos`, `GET /pedidos/:id` | Cliente (propios) / Admin y Vendedor (todos) |
| Pedidos | `POST /pedidos` | Usuario autenticado (transacción SQL con descuento de stock) |
| Pedidos | `PATCH /pedidos/:id/estado` | Administrador o Vendedor |
| Reportes | `GET /reportes/ventas` | Solo Administrador |
| Reportes | `GET /reportes/stock-critico`, `GET /reportes/categorias` | Administrador o Vendedor |

## Seguridad
* **Contraseñas:** `bcryptjs` (costo 10) antes de persistir en PostgreSQL.
* **Cookies `HttpOnly` + Doble Token (`jose`):**
   * **Access Token (15 minutos):** Firmado con `HS256` (`JWT_ACCESS_SECRET`), enviado en cookie `HttpOnly` (`path: '/'`). Al no ser accesible desde JavaScript (`document.cookie`), mitiga ataques XSS.
   * **Refresh Token (7 días):** Firmado con `HS256` (`JWT_REFRESH_SECRET`), enviado en cookie `HttpOnly` restringida a `path: '/api/v1/auth'`.

* **Redis y Rotación de Sesiones:** Cada Refresh Token posee un identificador único (`jti`) guardado en Redis (`refresh:<usuarioId>:<jti>`) con expiración automática (TTL de 7 días). Al renovar el token se aplica rotación (se invalida el `jti` anterior y se emite uno nuevo); si un administrador desactiva a un usuario o este cierra sesión, su clave se elimina de Redis al instante.
* **Datos ajenos:** Un usuario solo accede a su propia cuenta salvo que posea rol `Administrador`.

Diagrama de secuencia del login: <img width="2619" height="1372" alt="D Sec v2" src="https://github.com/user-attachments/assets/5a185297-a742-41dd-8e79-7660bf5c8fe9" />


## Cómo ejecutar el proyecto (Paso a paso)

### Requisitos previos

1. **Node.js 22** (o v18+)
2. **PostgreSQL** corriendo en el puerto `5432`
3. **Redis** corriendo en el puerto `6379` *(obligatorio para iniciar sesión y manejar tokens)*

### Paso 1: Instalar y levantar Redis (Obligatorio)

```bash
# Opción Docker:
docker run -d --name redis-sonido-vivo -p 6379:6379 redis:alpine

# Opción Ubuntu / Debian:
sudo apt update && sudo apt install redis-server -y
sudo systemctl enable --now redis-server

# Verificar:
redis-cli ping
# Debe responder: PONG

```


### Paso 2: Configurar variables de entorno (`.env`)

1. Clona el repositorio, instala dependencias y copia el archivo de ejemplo:
```bash
npm install
cp env.example .env

```

2. Completa `.env` con tus credenciales locales (las claves JWT deben tener **mínimo 32 caracteres** cada una y ser distintas):
```env
PORT=3000

# Base de datos PostgreSQL (usar DB_SSL=false en local y DB_SSL=true en AWS RDS)
DB_HOST=localhost
DB_PORT=5432
DB_NAME=sonido_vivo
DB_USER=postgres
DB_PASSWORD=tu_password_postgres
DB_SSL=false

# Redis (Sesiones y Refresh Tokens)
REDIS_URL=redis://127.0.0.1:6379

# Claves JWT (mínimo 32 caracteres cada una)
JWT_ACCESS_SECRET=clave_secreta_access_de_al_menos_32_caracteres_123
JWT_REFRESH_SECRET=clave_secreta_refresh_de_al_menos_32_caracteres_456

# CORS y Cookies (en local usar HTTPS=false)
FRONTEND_URL=http://[IP_ELASTICA]
HTTPS=false

```

### Paso 3: Arrancar el servidor y conectar el Frontend

```bash
npm start
# O en modo desarrollo:
npm run dev

```

### Solución rápida de errores comunes

| Error | Causa | Solución |
| --- | --- | --- |
| `connect ECONNREFUSED 127.0.0.1:6379` | Redis está apagado o no instalado. | Inicia Redis (`sudo service redis-server start` o Docker) y comprueba con `redis-cli ping`. |
| `Falta JWT_ACCESS_SECRET en .env o tiene menos de 32 caracteres` | Falta la variable o la clave es corta. | Verifica que `JWT_ACCESS_SECRET` y `JWT_REFRESH_SECRET` tengan **32 o más caracteres**. |
| `connect ECONNREFUSED 127.0.0.1:5432` | PostgreSQL detenido o credenciales incorrectas. | Inicia PostgreSQL y revisa `DB_HOST`, `DB_USER`, `DB_PASSWORD` y `DB_NAME` en `.env`. |
| Inicio sesión pero al recargar (`F5`) me saca | `HTTPS=true` en local o `VITE_API_URL` con URL absoluta. | Deja `HTTPS=false` en backend `.env` y `VITE_API_URL=/api/v1` en frontend `.env`. |

---

## Estado del trabajo

| Módulo / Operación | Estado |
| --- | --- |
| Autenticación con Cookies `HttpOnly` + Redis (`login`, `registro`, `refresh`, `me`, `logout`) | Listo |
| Gestión de usuarios y roles (CRUD + activación/desactivación con revocación) | Listo |
| Perfil de usuario propio (`/usuarios/me` y cambio de contraseña) | Listo |
| Catálogo público (productos, marcas, modelos, categorías) | Listo |
| Ubicaciones y puntos de retiro (regiones, comunas, coordenadas mapa) | Listo |
| Pedidos con transacción SQL, validación y descuento automático de stock | Listo |
| Reportes ejecutivos (ventas por período, stock crítico, resumen por categoría) | Listo |


## Pruebas
**Herramientas utilizadas:**
* **Swagger UI (`/api-docs`):** Documentación interactiva y ejecución de endpoints autenticados mediante cookie de sesión.
* **Postman:** Validación de códigos de estado (`200`, `201`, `204`, `400`, `401`, `403`, `404`, `409`), reglas de negocio (stock insuficiente, correo/RUN duplicado) y expiración/rotación de tokens.
* **Integración Frontend (React + Axios):** Verificación completa de flujos de usuario con `withCredentials: true` y CORS.

**Casos de prueba principales validados:**
1. **Validación de formato (DTOs):**
   - Rechazo de peticiones con datos faltantes, correos inválidos, formato de RUN incorrecto o contraseñas fuera del rango permitido (4 a 64 caracteres), devolviendo estado HTTP `400 Bad Request`.
2. **Autenticación y Persistencia:**
   - Inicio de sesión exitoso utilizando la cuenta administradora semilla , verificando la correcta generación y recepción del token JWT.
   - Rechazo de acceso (estado HTTP `401 Unauthorized`) al ingresar credenciales incorrectas.
3. **Seguridad y Control de Acceso (Middlewares):**
   - Bloqueo de acceso a rutas protegidas cuando no se provee un token JWT, o cuando este se encuentra expirado (estado HTTP `401`).
   - Verificación de roles: Intento deliberado de acceder a la ruta `GET /usuarios` utilizando un token de rol "Cliente", verificando que el sistema lo rechace correctamente por privilegios insuficientes (estado HTTP `403 Forbidden`).
4. **Reglas de Negocio:**
   - Prevención de registros duplicados: Verificación de que el sistema retorna `409 Conflict` al intentar registrar un usuario con un correo o RUN ya existente en PostgreSQL.
## Material complementario
Carpeta de Drive con documentos del semestre: https://drive.google.com/drive/folders/1yBC232qOvIjry0WJZZulEDMttQJMAu9i?usp=drive_link
