const assert = require("node:assert/strict");
const { test, beforeEach, after, mock } = require("node:test");
const express = require("express");
const jwt = require("jsonwebtoken");
const { mockRequire, sendRequest } = require("../helpers/testing-utils");

const Usuario = {
  findByPk: mock.fn(),
  findAndCountAll: mock.fn(),
  findOne: mock.fn(),
  create: mock.fn(),
};
const Role = { findOne: mock.fn() };
mockRequire(__filename, "../models/usuario", Usuario);
mockRequire(__filename, "../models/role", Role);

const usuariosRouter = require("../routes/usuarios");
const { notFound, manejarErrores } = require("../middleware/manejar-errores");

const originalSecret = process.env.SECRETORPRIVATEKEY;
const ADMIN_ID = 1;
const USER_ID = 2;
const SECRET = "usuarios-test-secret";
const app = express();
app.use(express.json());
app.use("/api/usuarios", usuariosRouter);
app.use(notFound);
app.use(manejarErrores);

const resetMock = (fn) => {
  fn.mock.resetCalls();
  fn.mock.mockImplementation(async () => undefined);
};

beforeEach(() => {
  process.env.SECRETORPRIVATEKEY = SECRET;
  Object.values(Usuario).forEach(resetMock);
  resetMock(Role.findOne);
});

after(() => {
  if (originalSecret === undefined) {
    delete process.env.SECRETORPRIVATEKEY;
  } else {
    process.env.SECRETORPRIVATEKEY = originalSecret;
  }
});

test("lists users with 200 OK", async () => {
  const usuarios = [{ uid: USER_ID, apellido: "Quispe" }];
  Usuario.findAndCountAll.mock.mockImplementation(async () => ({
    count: 1,
    rows: usuarios,
  }));

  const response = await sendRequest(app, "/api/usuarios?limite=10&desde=20");

  assert.equal(response.status, 200);
  assert.deepEqual(response.body, { total: 1, usuarios });
  assert.deepEqual(Usuario.findAndCountAll.mock.calls[0].arguments[0], {
    where: { estado: true },
    include: [{ model: Role, as: "role", attributes: ["rol"] }],
    offset: 20,
    limit: 10,
    order: [["id", "ASC"]],
  });
});

test("rejects invalid pagination with 400 Bad Request", async () => {
  const response = await sendRequest(app, "/api/usuarios?limite=0");

  assert.equal(response.status, 400);
  assert.equal(response.body.ok, false);
  assert.equal(response.body.errores.length, 1);
  assert.equal(Usuario.findAndCountAll.mock.callCount(), 0);
});

test("creates users with 201 Created", async () => {
  Role.findOne.mock.mockImplementation(async () => ({ id: 3 }));
  Usuario.findOne.mock.mockImplementation(async () => null);
  Usuario.create.mock.mockImplementation(async () => ({ id: USER_ID }));
  Usuario.findByPk.mock.mockImplementation(async () => ({
    uid: USER_ID,
    correo: "user@example.com",
  }));

  const response = await sendRequest(app, "/api/usuarios", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      nombre: "Usuario Prueba",
      apellido: "Quispe",
      correo: "user@example.com",
      password: "secreto123",
      rol: "USER_ROLE",
    }),
  });

  assert.equal(response.status, 201);
  assert.equal(response.body.msg, "Usuario creado exitosamente");
  assert.equal(Usuario.create.mock.calls[0].arguments[0].correo, "user@example.com");
  assert.equal(Usuario.create.mock.calls[0].arguments[0].apellido, "Quispe");
  assert.equal(Usuario.create.mock.calls[0].arguments[0].roleId, 3);
  assert.notEqual(Usuario.create.mock.calls[0].arguments[0].password, "secreto123");
});

test("public registration rejects ADMIN_ROLE", async () => {
  const response = await sendRequest(app, "/api/usuarios", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      nombre: "Administrador",
      apellido: "Prueba",
      correo: "admin@example.com",
      password: "secreto123",
      rol: "ADMIN_ROLE",
    }),
  });

  assert.equal(response.status, 400);
  assert.equal(Role.findOne.mock.callCount(), 0);
  assert.equal(Usuario.create.mock.callCount(), 0);
});

test("admin endpoint creates an administrator for authenticated admins", async () => {
  Usuario.findByPk.mock.mockImplementation(async (id) => (
    Number(id) === ADMIN_ID
      ? { id: ADMIN_ID, estado: true, rol: "ADMIN_ROLE" }
      : { uid: 3, correo: "new-admin@example.com" }
  ));
  Role.findOne.mock.mockImplementation(async () => ({ id: 1 }));
  Usuario.findOne.mock.mockImplementation(async () => null);
  Usuario.create.mock.mockImplementation(async () => ({ id: 3 }));
  const token = jwt.sign({ uid: ADMIN_ID }, SECRET);

  const response = await sendRequest(app, "/api/usuarios/admin", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      nombre: "Administrador",
      apellido: "Prueba",
      correo: "new-admin@example.com",
      password: "secreto123",
      rol: "ADMIN_ROLE",
    }),
  });

  assert.equal(response.status, 201);
  assert.equal(Usuario.create.mock.calls[0].arguments[0].roleId, 1);
});

test("admin endpoint requires an administrator token", async () => {
  const response = await sendRequest(app, "/api/usuarios/admin", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      nombre: "Administrador",
      apellido: "Prueba",
      correo: "new-admin@example.com",
      password: "secreto123",
      rol: "ADMIN_ROLE",
    }),
  });

  assert.equal(response.status, 401);
  assert.equal(Usuario.create.mock.callCount(), 0);
});

test("admin endpoint rejects tokens belonging to regular users", async () => {
  Usuario.findByPk.mock.mockImplementation(async () => ({
    id: USER_ID,
    estado: true,
    rol: "USER_ROLE",
  }));
  const token = jwt.sign({ uid: USER_ID }, SECRET);

  const response = await sendRequest(app, "/api/usuarios/admin", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      nombre: "Administrador",
      apellido: "Prueba",
      correo: "new-admin@example.com",
      password: "secreto123",
      rol: "ADMIN_ROLE",
    }),
  });

  assert.equal(response.status, 403);
  assert.equal(Usuario.create.mock.callCount(), 0);
});

test("returns 409 Conflict when the email already exists", async () => {
  Role.findOne.mock.mockImplementation(async () => ({ id: 3 }));
  Usuario.findOne.mock.mockImplementation(async () => ({ id: USER_ID }));

  const response = await sendRequest(app, "/api/usuarios", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      nombre: "Usuario Prueba",
      apellido: "Quispe",
      correo: "user@example.com",
      password: "secreto123",
      rol: "USER_ROLE",
    }),
  });

  assert.equal(response.status, 409);
  assert.equal(Usuario.create.mock.callCount(), 0);
});

test("requires a surname when creating a user", async () => {
  const response = await sendRequest(app, "/api/usuarios", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      nombre: "Usuario Prueba",
      correo: "user@example.com",
      password: "secreto123",
      rol: "USER_ROLE",
    }),
  });

  assert.equal(response.status, 400);
  assert.equal(Usuario.create.mock.callCount(), 0);
});

test("returns 404 when an update target no longer exists", async () => {
  Role.findOne.mock.mockImplementation(async () => ({ id: 3 }));
  Usuario.findByPk.mock.mockImplementation(async (id) => (
    Number(id) === ADMIN_ID
      ? { id: ADMIN_ID, estado: true, rol: "ADMIN_ROLE" }
      : null
  ));
  const token = jwt.sign({ uid: ADMIN_ID }, SECRET);

  const response = await sendRequest(app, `/api/usuarios/${USER_ID}`, {
    method: "PUT",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ rol: "USER_ROLE" }),
  });

  assert.equal(response.status, 404);
  assert.equal(response.body.msg, "Usuario no encontrado");
});

test("user updates require an administrator token", async () => {
  const response = await sendRequest(app, `/api/usuarios/${USER_ID}`, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ rol: "ADMIN_ROLE" }),
  });

  assert.equal(response.status, 401);
  assert.equal(Role.findOne.mock.callCount(), 0);
});

test("regular users cannot update roles", async () => {
  Usuario.findByPk.mock.mockImplementation(async () => ({
    id: USER_ID,
    estado: true,
    rol: "USER_ROLE",
  }));
  const token = jwt.sign({ uid: USER_ID }, SECRET);

  const response = await sendRequest(app, `/api/usuarios/${USER_ID}`, {
    method: "PUT",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ rol: "ADMIN_ROLE" }),
  });

  assert.equal(response.status, 403);
  assert.equal(Role.findOne.mock.callCount(), 0);
});

test("returns 404 when a delete target no longer exists", async () => {
  Usuario.findByPk.mock.mockImplementation(async (id) => (
    Number(id) === ADMIN_ID
      ? { id: ADMIN_ID, rol: "ADMIN_ROLE", estado: true }
      : null
  ));
  const token = jwt.sign({ uid: ADMIN_ID }, SECRET);

  const response = await sendRequest(app, `/api/usuarios/${USER_ID}`, {
    method: "DELETE",
    headers: { "x-token": token },
  });

  assert.equal(response.status, 404);
  assert.equal(response.body.msg, "Usuario no encontrado");
});

test("maps database failures to 500 instead of leaving the request open", async (context) => {
  context.mock.method(console, "error", () => {});
  Usuario.findAndCountAll.mock.mockImplementation(async () => {
    throw new Error("database unavailable");
  });

  const response = await sendRequest(app, "/api/usuarios");

  assert.equal(response.status, 500);
  assert.deepEqual(response.body, {
    ok: false,
    msg: "Error interno del servidor",
  });
});
