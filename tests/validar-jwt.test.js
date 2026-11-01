const assert = require("node:assert/strict");
const { test, beforeEach, after, mock } = require("node:test");
const jwt = require("jsonwebtoken");
const Usuario = { findByPk: mock.fn() };
const Role = {};
const { mockRequire } = require("../helpers/testing-utils");

mockRequire(__filename, "../models/usuario", Usuario);
mockRequire(__filename, "../models/role", Role);

const { validarJWT } = require("../middleware/validar-jwt");
const SECRET = "test-secret";
const originalSecret = process.env.SECRETORPRIVATEKEY;

const crearRespuesta = () => ({
  status: mock.fn(function status(code) {
    this.statusCode = code;
    return this;
  }),
  json: mock.fn(),
});

const crearRequest = (token) => ({
  get: mock.fn((header) => (header === "x-token" ? token : undefined)),
});

beforeEach(() => {
  process.env.SECRETORPRIVATEKEY = SECRET;
  Usuario.findByPk.mock.resetCalls();
  Usuario.findByPk.mock.mockImplementation(async () => undefined);
});

after(() => {
  if (originalSecret === undefined) {
    delete process.env.SECRETORPRIVATEKEY;
  } else {
    process.env.SECRETORPRIVATEKEY = originalSecret;
  }
});

test("responds 401 when the token has expired", async () => {
  const token = jwt.sign({ uid: 11 }, SECRET, { expiresIn: -1 });
  const req = crearRequest(token);
  const res = crearRespuesta();
  const next = mock.fn();

  await validarJWT(req, res, next);

  assert.equal(res.status.mock.calls[0].arguments[0], 401);
  assert.deepEqual(res.json.mock.calls[0].arguments[0], {
    ok: false,
    msg: "Token expirado",
  });
  assert.equal(next.mock.callCount(), 0);
});

test("rejects a token without the expected numeric uid", async () => {
  const token = jwt.sign({ uid: "not-an-integer" }, SECRET);
  const req = crearRequest(token);
  const res = crearRespuesta();
  const next = mock.fn();

  await validarJWT(req, res, next);

  assert.equal(res.status.mock.calls[0].arguments[0], 401);
  assert.deepEqual(res.json.mock.calls[0].arguments[0], {
    ok: false,
    msg: "Token no valido",
  });
  assert.equal(Usuario.findByPk.mock.callCount(), 0);
  assert.equal(next.mock.callCount(), 0);
});

test("continues with the user when the token is valid", async () => {
  const uid = 11;
  const token = jwt.sign({ uid }, SECRET);
  const usuario = { estado: true };
  Usuario.findByPk.mock.mockImplementation(async () => usuario);
  const req = crearRequest(token);
  const res = crearRespuesta();
  const next = mock.fn();

  await validarJWT(req, res, next);

  assert.equal(Usuario.findByPk.mock.calls[0].arguments[0], uid);
  assert.equal(req.usuario, usuario);
  assert.equal(next.mock.callCount(), 1);
  assert.equal(res.status.mock.callCount(), 0);
});

test("passes database errors to the error handler", async () => {
  const uid = 11;
  const token = jwt.sign({ uid }, SECRET);
  const error = new Error("Database unavailable");
  Usuario.findByPk.mock.mockImplementation(async () => {
    throw error;
  });
  const req = crearRequest(token);
  const res = crearRespuesta();
  const next = mock.fn();

  await validarJWT(req, res, next);

  assert.equal(next.mock.calls[0].arguments[0], error);
  assert.equal(res.status.mock.callCount(), 0);
});
