require("dotenv").config();

const Role = require("./models/role");
const { dbConection, sequelize } = require("./database/config");

const roles = ["ADMIN_ROLE", "USER_ROLE", "VENTAS_ROLE"];

const crearRoles = async () => {
  try {
    await dbConection();
    for (const rol of roles) {
      await Role.findOrCreate({ where: { rol } });
    }
    console.log("Roles iniciales creados o ya existentes.");
  } finally {
    await sequelize.close();
  }
};

crearRoles().catch((error) => {
  console.error("No se pudieron crear los roles:", error);
  process.exitCode = 1;
});
