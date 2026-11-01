const mysql = require("mysql2/promise");

const isUnknownDatabaseError = (error) => (
  error?.original?.code === "ER_BAD_DB_ERROR"
  || error?.parent?.code === "ER_BAD_DB_ERROR"
  || error?.cause?.code === "ER_BAD_DB_ERROR"
);

const createDatabase = async (config, createConnection = mysql.createConnection) => {
  if (!config.rootPassword) {
    throw new Error(
      "La base de datos no existe. Configure MYSQL_ROOT_PASSWORD para crearla automáticamente.",
    );
  }

  const connection = await createConnection({
    host: config.host,
    port: config.port,
    user: "root",
    password: config.rootPassword,
  });

  try {
    const database = `\`${config.database.replace(/`/g, "``")}\``;
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS ${database} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
    );
  } finally {
    await connection.end();
  }
};

const connectToDatabase = async (
  sequelize,
  config,
  createConnection = mysql.createConnection,
) => {
  try {
    await sequelize.authenticate();
  } catch (error) {
    if (!isUnknownDatabaseError(error)) {
      throw error;
    }

    await createDatabase(config, createConnection);
    await sequelize.authenticate();
  }
};

module.exports = connectToDatabase;
