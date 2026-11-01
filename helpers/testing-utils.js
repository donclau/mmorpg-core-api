const Module = require("node:module");
const path = require("node:path");
const { once } = require("node:events");

const mockRequire = (testFile, request, exports) => {
  const filename = require.resolve(request, { paths: [path.dirname(testFile)] });
  const mockedModule = new Module(filename);
  mockedModule.filename = filename;
  mockedModule.loaded = true;
  mockedModule.exports = exports;
  require.cache[filename] = mockedModule;
};

const sendRequest = async (app, route, options = {}) => {
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");

  try {
    const response = await fetch(`http://127.0.0.1:${server.address().port}${route}`, {
      method: options.method || "GET",
      headers: options.headers,
      body: options.body,
    });
    const text = await response.text();

    return {
      status: response.status,
      body: text ? JSON.parse(text) : undefined,
    };
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  }
};

module.exports = {
  mockRequire,
  sendRequest,
};
