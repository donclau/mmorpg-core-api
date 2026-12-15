# MMORPG Core API

API central de MMORPG para gestionar cuentas de usuario y autenticación,
implementada con Node.js, Express, Sequelize y MySQL 8.

## Requisitos

- Node.js 20 o posterior y npm.
- Docker Desktop con Docker Compose, o una instancia MySQL 8 accesible.

## Configuración y ejecución con Docker

Desde la raíz del proyecto, cree el archivo de entorno si aún no existe y
reemplace los valores de ejemplo por contraseñas y una clave JWT propias. Si
ya hay un `.env` de la configuración MongoDB anterior, actualícelo sin
sobrescribir ni publicar sus secretos:

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Inicie MySQL y la API:

```bash
docker compose up --build -d
docker compose ps
docker compose logs -f api
```

Compose espera a que el servicio MySQL esté saludable antes de arrancar la API.
Si `MYSQL_DATABASE` no existe, la API la crea usando `MYSQL_ROOT_PASSWORD`;
después Sequelize crea las tablas que falten. La base se conserva en el volumen
`mysql_data` aunque se detengan o actualicen los contenedores.

En una terminal aparte, cargue los roles y luego los usuarios de ejemplo:

```bash
docker compose exec api npm run seed:roles
docker compose exec api npm run seed:users
```

La API queda disponible en `http://localhost:8080` (o en el puerto indicado
por `PORT` en `.env`). Para detener los servicios sin borrar los datos:

```bash
docker compose down
```

Para borrar también la base de datos persistida:

```bash
docker compose down --volumes
```

El último comando elimina los datos locales de MySQL.

### MySQL con `docker run` y API local

Si ejecuta MySQL con `docker run` en vez de Compose, configure en `.env`
`MYSQL_HOST=127.0.0.1`, `MYSQL_PORT=3306`, `MYSQL_DATABASE=mmorpg_core`,
`MYSQL_USER=rest_user`, el mismo `MYSQL_PASSWORD` y `MYSQL_ROOT_PASSWORD`
usados al crear el contenedor. La API puede crear `mmorpg_core` al arrancar si
no existe. El archivo


El nombre del proyecto Compose ahora es `mmorpg-core-api`; por ello, el
volumen nuevo tiene un nombre distinto al de la configuración anterior. Si
ya había datos en el volumen antiguo, `docker compose down` los conserva, pero
la base `mmorpg_core` nueva no importa automáticamente los datos de
`rest_server`. Haga una copia de seguridad y migre los datos manualmente antes
de retirar el volumen anterior.

## Ejecución local sin Docker

1. Copie `.env.example` a `.env` y configure `MYSQL_HOST`, `MYSQL_PORT`,
   `MYSQL_DATABASE`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_ROOT_PASSWORD` y
   `SECRETORPRIVATEKEY`.
2. Si la base indicada por `MYSQL_DATABASE` no existe, la aplicación la crea
   con el usuario root y la contraseña `MYSQL_ROOT_PASSWORD`. Ese usuario debe
   poder conectarse desde la API; luego Sequelize crea las tablas.
3. Instale y arranque:

```bash
npm install
npm run seed:roles
npm run seed:users
npm run admin:create-first
npm start
```

Las semillas pueden ejecutarse más de una vez: los roles existentes no se
duplican y los correos de usuario ya registrados se omiten. Los usuarios de
ejemplo nuevos comparten la contraseña inicial `User1234!`; cámbiela antes de
usar estos datos fuera de desarrollo. Se generan 300 usuarios con nombres y
apellidos de origen boliviano, argentino y peruano; cada nombre y apellido
aparece como máximo tres veces.

Para ejecutar las pruebas:

```bash
npm test
```

Las pruebas usan el ejecutor integrado `node:test` de Node.js, sin
dependencias adicionales de pruebas.

## Esquema de datos y relaciones

La base de datos predeterminada es `mmorpg_core` y Sequelize administra estas
tablas:

- **`roles`**: catálogo de roles. `id` es la clave primaria y `rol` es único
  (por ejemplo, `ADMIN_ROLE` y `USER_ROLE`).
- **`usuarios`**: datos de acceso y perfil (`nombre`, `apellido`, `correo`,
  `password` cifrada, `imagen`, `estado` y `google`). `id` es la clave primaria,
  `correo` es único y `role_id` referencia `roles.id`. Un rol puede pertenecer
  a muchos usuarios; cada usuario tiene un rol.

Las claves primarias son enteros autoincrementales. En la API el identificador
de usuario se entrega como `uid`; los endpoints de usuario reciben
identificadores enteros positivos. Los identificadores y JWT emitidos por la
versión MongoDB no son compatibles con esta versión.

`sequelize.sync()` crea tablas faltantes al arrancar, pero no modifica tablas
existentes ni migra documentos desde MongoDB. Al iniciar, la aplicación sí
agrega `usuarios.apellido` si falta, sin modificar los registros existentes;
los apellidos anteriores quedan en `NULL`. Exporte y transforme los datos
MongoDB por separado antes de cambiar producción; haga una copia de seguridad
antes de cualquier importación.

## Variables de entorno

| Variable | Uso | Valor de ejemplo |
| --- | --- | --- |
| `PORT` | Puerto HTTP de la API | `8080` |
| `MYSQL_HOST` | Host MySQL (`mysql` dentro de Compose) | `localhost` |
| `MYSQL_PORT` | Puerto MySQL | `3306` |
| `MYSQL_DATABASE` | Base de datos | `mmorpg_core` |
| `MYSQL_USER` | Usuario MySQL de la aplicación | `rest_user` |
| `MYSQL_PASSWORD` | Contraseña MySQL de la aplicación | — |
| `MYSQL_ROOT_PASSWORD` | Contraseña root para Compose y crear la base si falta | — |
| `SECRETORPRIVATEKEY` | Secreto para firmar JWT | — |

No agregue `.env` al repositorio ni reutilice las credenciales de ejemplo.

Si ya tiene un `.env`, cambie `MYSQL_DATABASE` a `mmorpg_core` y tenga en
cuenta las instrucciones de migración del volumen indicadas arriba.

## Scripts disponibles

- `npm start`: inicia la API.
- `npm test`: ejecuta las pruebas.
- `npm run seed:roles`: crea los roles iniciales si no existen.
- `npm run seed:users`: crea hasta 300 usuarios de ejemplo que todavía no
  existan.
- `npm run admin:create-first`: crea el primer administrador solicitando la
  contraseña de forma oculta en una terminal interactiva.

## API

### Listar usuarios

```http
GET /api/usuarios?limite=10&desde=0
```

### Crear usuario

```http
POST /api/usuarios
Content-Type: application/json
```

```json
{
  "nombre": "Nombre",
  "apellido": "Apellido",
  "correo": "usuario@example.com",
  "password": "secreto123",
  "rol": "USER_ROLE"
}
```

### Iniciar sesión

```http
POST /api/auth/login
Content-Type: application/json
```

```json
{
  "correo": "usuario@example.com",
  "password": "secreto123"
}
```

### Actualizar o desactivar usuario

```http
PUT /api/usuarios/12
DELETE /api/usuarios/12
```

La actualización y la baja lógica requieren un JWT de administrador.

### Personajes

```http
POST /api/personajes
GET /api/personajes?limite=10&desde=0
GET /api/personajes/usuario/12?limite=10&desde=0
```

#### Crear un personaje

La creación requiere un JWT válido de un usuario activo con rol `ADMIN_ROLE`.
El token se envía en el encabezado `Authorization`, usando el esquema `Bearer`,
y vence a las cuatro horas.
Un usuario puede tener varios personajes.

Antes de crear uno:

1. Inicie la API y asegúrese de que MySQL esté disponible.
2. Asegúrese de que exista un usuario administrador activo. Los usuarios de
   ejemplo creados por `npm run seed:users` tienen rol `USER_ROLE`, no son
   administradores.
3. Inicie sesión con las credenciales del administrador para obtener el JWT:

```powershell
curl.exe -X POST http://localhost:8080/api/auth/login `
  -H "Content-Type: application/json" `
  -d '{ "correo": "admin@example.com", "password": "su-contraseña" }'
```

La respuesta contiene `"token": "<jwt>"`. Copie ese valor y úselo en la
petición de creación. Para encontrar el ID del usuario destinatario, consulte
`GET /api/usuarios`; el identificador aparece como `uid`.

Petición:

```http
POST /api/personajes
Content-Type: application/json
Authorization: Bearer TU_JWT
```

```json
{
  "id": 12,
  "nombre_personaje": "Guerrero",
  "nivel": 1,
  "cantidad_oro": 0
}
```

Campos:

| Campo | Obligatorio | Reglas |
| --- | --- | --- |
| `id` | Sí | ID entero positivo de un usuario existente y activo. Es el propietario del personaje, no el ID del personaje. |
| `nombre_personaje` | Sí | Texto no vacío de hasta 100 caracteres. |
| `nivel` | Sí | Entero positivo. |
| `cantidad_oro` | Sí | Entero mayor o igual a cero. |

`id_personaje` no se envía: se genera automáticamente en el servidor. Los
valores numéricos deben caber en un entero sin signo de MySQL (`0` a
`4294967295`; el nivel y el ID deben ser mayores que cero).

Ejemplo PowerShell con `curl.exe`:

```powershell
$token = "<JWT obtenido en el login>"
curl.exe -X POST http://localhost:8080/api/personajes `
  -H "Content-Type: application/json" `
  -H "Authorization: Bearer $token" `
  -d '{ "id": 12, "nombre_personaje": "Guerrero", "nivel": 1, "cantidad_oro": 0 }'
```

Respuesta exitosa (`201 Created`):

```json
{
  "msg": "Personaje creado exitosamente",
  "personaje": {
    "id_personaje": 1,
    "id": 12,
    "nombre_personaje": "Guerrero",
    "nivel": 1,
    "cantidad_oro": 0
  }
}
```

Errores habituales: `400` si algún campo es inválido, `401` si falta o no es
válido el JWT, `403` si el usuario autenticado no tiene rol `ADMIN_ROLE`, y
`404` si el ID no corresponde a un usuario activo.

El registro público `POST /api/usuarios` solo permite crear cuentas con
`USER_ROLE`; el servidor asigna ese rol y rechaza `ADMIN_ROLE`. Para crear
otras cuentas o asignar roles administrativos, un administrador autenticado
puede usar:

```http
POST /api/usuarios/admin
Content-Type: application/json
Authorization: Bearer <JWT_ADMIN>
```

```json
{
  "nombre": "Nuevo administrador",
  "apellido": "Apellido",
  "correo": "nuevo-admin@example.com",
  "password": "una-clave-segura",
  "rol": "ADMIN_ROLE"
}
```

La ruta también admite `USER_ROLE`. Tanto esta operación como
`PUT /api/usuarios/:id` y `DELETE /api/usuarios/:id` requieren un JWT de
`ADMIN_ROLE`. Para crear la primera cuenta, inicia MySQL y ejecuta desde una
terminal interactiva:

```powershell
npm run seed:roles
npm run admin:create-first
```

El script [createFirstAdmin.js](./createFirstAdmin.js) crea la cuenta con
nombre `Pancracio`, apellido `Eutaradobio` y correo
`elpancradelpueblo@gmail.com`. Solicita la contraseña sin mostrarla en
pantalla, exige al menos 12 caracteres, la cifra con bcrypt y nunca la escribe
en el código ni en los logs. Si ya existe una cuenta con ese correo, aborta
sin cambiarla. Usa una contraseña única y robusta; evita reutilizar
contraseñas compartidas por chat o repositorios. Después, inicia sesión en
`POST /api/auth/login` con el correo y la contraseña elegidos para obtener el
JWT de administrador. No expongas credenciales de base de datos ni dejes
disponible una cuenta administrativa predeterminada.

Los dos endpoints GET siguen siendo públicos:

- `GET /api/personajes?limite=10&desde=0`: lista todos los personajes.
- `GET /api/personajes/usuario/12?limite=10&desde=0`: lista los personajes de
  un usuario.

Ambos aceptan `limite` (de `1` a `100`, predeterminado `5`) y `desde` (entero
mayor o igual a cero, predeterminado `0`).

El detalle de validaciones y respuestas está en [documentacion/](./documentacion/).
La descripción general del comportamiento actual, la configuración, la
ejecución y todos los endpoints está en
[documentacion-proyecto.md](./documentacion-proyecto.md).
