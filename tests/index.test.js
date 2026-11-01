const assert = require("node:assert/strict");
const { test } = require("node:test");
const Server = require("../models/server");
const { sendRequest } = require("../helpers/testing-utils");

test("assembles the Express application and JSON error handling", async () => {
  const app = new Server().app;
  const response = await sendRequest(app, "/not-a-route");
  assert.equal(response.status, 404);
  assert.deepEqual(response.body, {
    ok: false,
    msg: "Ruta no encontrada: GET /not-a-route",
  });
});
