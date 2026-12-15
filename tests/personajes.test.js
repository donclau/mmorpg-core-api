const assert = require("node:assert/strict");
const { test, beforeEach, after, mock } = require("node:test");
const express = require("express");
const jwt = require("jsonwebtoken");
const { mockRequire, sendRequest } = require("../helpers/testing-utils");

const Usuario = { findByPk: mock.fn() };
const Role = {};
const Personaje = {
  findAndCountAll: mock.fn(),
  create: mock.fn(),
};
mockRequire(__filename, "../models/usuario", Usuario);
mockRequire(__filename, "../models/role", Role);
mockRequire(__filename, "../models/personaje", Personaje);

const personajesRouter = require("../routes/personajes");
const { notFound, manejarErrores } = require("../middleware/manejar-errores");
const app = express();
app.use(express.json());
app.use("/api/personajes", personajesRouter);
app.use(notFound);
app.use(manejarErrores);

const USER_ID = 12;
const ADMIN_ID = 1;
const SECRET = "personajes-test-secret";
const originalSecret = process.env.SECRETORPRIVATEKEY;

const crearToken = (uid) => jwt.sign({ uid }, SECRET);

const resetMock = (fn) => {
  fn.mock.resetCalls();
  fn.mock.mockImplementation(async () => undefined);
};

beforeEach(() => {
  process.env.SECRETORPRIVATEKEY = SECRET;
  Object.values(Usuario).forEach(resetMock);
  Object.values(Personaje).forEach(resetMock);
  Usuario.findByPk.mock.mockImplementation(async (id) => {
    if (Number(id) === ADMIN_ID) {
      return { id: ADMIN_ID, estado: true, rol: "ADMIN_ROLE" };
    }
    if (Number(id) === USER_ID) {
      return { id: USER_ID, estado: true, rol: "USER_ROLE" };
    }
    return null;
  });
});

after(() => {
  if (originalSecret === undefined) {
    delete process.env.SECRETORPRIVATEKEY;
  } else {
    process.env.SECRETORPRIVATEKEY = originalSecret;
  }
});

test("lists all characters with pagination", async () => {
  const personajes = [{ id_personaje: 1, id: USER_ID }];
  Personaje.findAndCountAll.mock.mockImplementation(async () => ({
    count: 1,
    rows: personajes,
  }));

  const response = await sendRequest(app, "/api/personajes?limite=10&desde=5");

  assert.equal(response.status, 200);
  assert.deepEqual(response.body, { total: 1, personajes });
  assert.deepEqual(Personaje.findAndCountAll.mock.calls[0].arguments[0], {
    offset: 5,
    limit: 10,
    order: [["id_personaje", "ASC"]],
  });
});

test("lists characters belonging to an active user", async () => {
  const personajes = [{ id_personaje: 1, id: USER_ID }];
  Usuario.findByPk.mock.mockImplementation(async (id) => (
    Number(id) === ADMIN_ID
      ? { id: ADMIN_ID, estado: true, rol: "ADMIN_ROLE" }
      : { id: USER_ID, estado: true, rol: "USER_ROLE" }
  ));
  Personaje.findAndCountAll.mock.mockImplementation(async () => ({
    count: 1,
    rows: personajes,
  }));

  const response = await sendRequest(
    app,
    `/api/personajes/usuario/${USER_ID}?limite=10&desde=0`,
  );

  assert.equal(response.status, 200);
  assert.deepEqual(response.body, { total: 1, personajes });
  assert.deepEqual(Personaje.findAndCountAll.mock.calls[0].arguments[0], {
    where: { id: USER_ID },
    offset: 0,
    limit: 10,
    order: [["id_personaje", "ASC"]],
  });
});

test("creates a character for an active user", async () => {
  const personaje = {
    id_personaje: 4,
    id: USER_ID,
    nombre_personaje: "Guerrero",
    nivel: 3,
    cantidad_oro: 25,
  };
  Usuario.findByPk.mock.mockImplementation(async (id) => (
    Number(id) === ADMIN_ID
      ? { id: ADMIN_ID, estado: true, rol: "ADMIN_ROLE" }
      : { id: USER_ID, estado: true, rol: "USER_ROLE" }
  ));
  Personaje.create.mock.mockImplementation(async () => personaje);

  const response = await sendRequest(app, "/api/personajes", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${crearToken(ADMIN_ID)}`,
    },
    body: JSON.stringify({
      id: USER_ID,
      nombre_personaje: "  Guerrero  ",
      nivel: 3,
      cantidad_oro: 25,
    }),
  });

  assert.equal(response.status, 201);
  assert.deepEqual(response.body, {
    msg: "Personaje creado exitosamente",
    personaje,
  });
  assert.deepEqual(Personaje.create.mock.calls[0].arguments[0], {
    id: USER_ID,
    nombre_personaje: "Guerrero",
    nivel: 3,
    cantidad_oro: 25,
  });
});

test("rejects character creation when the user does not exist or is inactive", async () => {
  const propietarios = [null, { id: USER_ID, estado: false }];
  for (const propietario of propietarios) {
    Usuario.findByPk.mock.mockImplementation(async (id) => (
      Number(id) === ADMIN_ID
        ? { id: ADMIN_ID, estado: true, rol: "ADMIN_ROLE" }
        : propietario
    ));
    const response = await sendRequest(app, "/api/personajes", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${crearToken(ADMIN_ID)}`,
      },
      body: JSON.stringify({
        id: USER_ID,
        nombre_personaje: "Guerrero",
        nivel: 1,
        cantidad_oro: 0,
      }),
    });

    assert.equal(response.status, 404);
  }
  assert.equal(Personaje.create.mock.callCount(), 0);
});

test("rejects invalid character data before accessing the database", async () => {
  const response = await sendRequest(app, "/api/personajes", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${crearToken(ADMIN_ID)}`,
    },
    body: JSON.stringify({
      id: USER_ID,
      nombre_personaje: " ",
      nivel: 0,
      cantidad_oro: -1,
    }),
  });

  assert.equal(response.status, 400);
  assert.equal(response.body.errores.length, 3);
  assert.equal(Usuario.findByPk.mock.callCount(), 1);
  assert.equal(Personaje.findAndCountAll.mock.callCount(), 0);
  assert.equal(Personaje.create.mock.callCount(), 0);
});

test("requires a valid JWT to create characters", async () => {
  const response = await sendRequest(app, "/api/personajes", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      id: USER_ID,
      nombre_personaje: "Guerrero",
      nivel: 1,
      cantidad_oro: 0,
    }),
  });

  assert.equal(response.status, 401);
  assert.equal(Personaje.create.mock.callCount(), 0);
});

test("only administrators can create characters", async () => {
  const response = await sendRequest(app, "/api/personajes", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${crearToken(USER_ID)}`,
    },
    body: JSON.stringify({
      id: USER_ID,
      nombre_personaje: "Guerrero",
      nivel: 1,
      cantidad_oro: 0,
    }),
  });

  assert.equal(response.status, 403);
  assert.equal(Personaje.create.mock.callCount(), 0);
});

test("returns 404 when listing characters for a missing user", async () => {
  Usuario.findByPk.mock.mockImplementation(async () => null);

  const response = await sendRequest(
    app,
    `/api/personajes/usuario/${USER_ID}`,
  );

  assert.equal(response.status, 404);
  assert.equal(Personaje.findAndCountAll.mock.callCount(), 0);
});
