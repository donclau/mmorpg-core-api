const assert = require("node:assert/strict");
const { test } = require("node:test");
const connectToDatabase = require("../database/connect-to-database");

const config = {
  host: "127.0.0.1",
  port: 3306,
  database: "mmorpg_core",
  rootPassword: "root-secret",
};

test("connects without administrative credentials when the database exists", async () => {
  let connectionAttempts = 0;
  const sequelize = {
    authenticate: async () => {
      connectionAttempts += 1;
    },
  };
  const createConnection = async () => {
    throw new Error("Should not connect as root");
  };

  await connectToDatabase(sequelize, config, createConnection);

  assert.equal(connectionAttempts, 1);
});

test("creates a missing database as root and retries the application connection", async () => {
  let connectionAttempts = 0;
  let rootConnectionConfig;
  let createDatabaseQuery;
  let connectionClosed = false;
  const sequelize = {
    authenticate: async () => {
      connectionAttempts += 1;
      if (connectionAttempts === 1) {
        const error = new Error("Unknown database");
        error.original = { code: "ER_BAD_DB_ERROR" };
        throw error;
      }
    },
  };
  const createConnection = async (connectionConfig) => {
    rootConnectionConfig = connectionConfig;
    return {
      query: async (query) => {
        createDatabaseQuery = query;
      },
      end: async () => {
        connectionClosed = true;
      },
    };
  };

  await connectToDatabase(sequelize, config, createConnection);

  assert.equal(connectionAttempts, 2);
  assert.deepEqual(rootConnectionConfig, {
    host: config.host,
    port: config.port,
    user: "root",
    password: config.rootPassword,
  });
  assert.match(createDatabaseQuery, /CREATE DATABASE IF NOT EXISTS `mmorpg_core`/);
  assert.equal(connectionClosed, true);
});

test("does not attempt database creation for unrelated connection errors", async () => {
  const connectionError = new Error("Access denied");
  const sequelize = {
    authenticate: async () => {
      throw connectionError;
    },
  };
  const createConnection = async () => {
    throw new Error("Should not connect as root");
  };

  await assert.rejects(
    connectToDatabase(sequelize, config, createConnection),
    (error) => error === connectionError,
  );
});
