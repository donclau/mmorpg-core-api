const { Sequelize } = require("sequelize");
const connectToDatabase = require("./connect-to-database");
const ensureUserSurnameColumn = require("./ensure-user-surname-column");

const host = process.env.MYSQL_HOST || "localhost";
const port = Number(process.env.MYSQL_PORT || 3306);
const database = process.env.MYSQL_DATABASE || "mmorpg_core";

const sequelize = new Sequelize(
  database,
  process.env.MYSQL_USER || "root",
  process.env.MYSQL_PASSWORD || "",
  {
    host,
    port,
    dialect: "mysql",
    logging: false,
  },
);

const dbConection = async () => {
  try {
    require("../models");
    await connectToDatabase(sequelize, {
      host,
      port,
      database,
      rootPassword: process.env.MYSQL_ROOT_PASSWORD,
    });
    await sequelize.sync();
    await ensureUserSurnameColumn(sequelize);
    console.log("Base de datos MMORPG MySQL conectada");
  } catch (error) {
    throw new Error("Error a la hora de iniciar la base de datos.", { cause: error });
  }
};

module.exports = {
  dbConection,
  sequelize,
};
