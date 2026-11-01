const assert = require("node:assert/strict");
const { test } = require("node:test");
const express = require("express");
const { notFound, manejarErrores } = require("../middleware/manejar-errores");
const { sendRequest } = require("../helpers/testing-utils");

const app = express();
app.use(express.json());
app.get("/internal-error", (req, res, next) => next(new Error("db details")));
app.get("/conflict", (req, res, next) => next({ code: "ER_DUP_ENTRY" }));
app.use(notFound);
app.use(manejarErrores);

test("returns 404 JSON for unknown endpoints", async () => {
  const response = await sendRequest(app, "/missing");

  assert.equal(response.status, 404);
  assert.deepEqual(response.body, {
    ok: false,
    msg: "Ruta no encontrada: GET /missing",
  });
});

test("maps duplicate database keys to 409 without leaking details", async () => {
  const response = await sendRequest(app, "/conflict");

  assert.equal(response.status, 409);
  assert.deepEqual(response.body, {
    ok: false,
    msg: "Ya existe un registro con esos datos",
  });
});

test("returns 400 JSON for malformed JSON bodies", async () => {
  const response = await sendRequest(app, "/missing", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{",
  });

  assert.equal(response.status, 400);
  assert.deepEqual(response.body, {
    ok: false,
    msg: "La solicitud contiene datos inválidos",
  });
});

test("returns a generic 500 and logs unexpected errors", async (context) => {
  const errorLog = context.mock.method(console, "error", () => {});
  const response = await sendRequest(app, "/internal-error");

  assert.equal(response.status, 500);
  assert.deepEqual(response.body, {
    ok: false,
    msg: "Error interno del servidor",
  });
  assert.equal(JSON.stringify(response.body).includes("db details"), false);
  assert.equal(errorLog.mock.callCount(), 1);
});
