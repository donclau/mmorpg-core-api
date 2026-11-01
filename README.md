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
[machete.txt](./machete.txt) contiene el comando y los pasos PowerShell para
esperar a MySQL y asegurar la base y permisos antes de iniciar la API. Estos
pasos no eliminan ni recrean el volumen. Si el contenedor ya existe, inícielo
con `docker start mmorpg-core-mysql` en lugar de volver a ejecutar `docker run`.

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
  (por ejemplo, `ADMIN_ROLE`, `USER_ROLE` y `VENTAS_ROLE`).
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

La actualización requiere el campo `rol`. La baja lógica requiere un JWT de
administrador.

El detalle de validaciones y respuestas está en [documentacion/](./documentacion/).
