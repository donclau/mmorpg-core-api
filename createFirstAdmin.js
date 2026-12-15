require("dotenv").config();

const bcrypt = require("bcryptjs");
const Role = require("./models/role");
const Usuario = require("./models/usuario");
const { dbConection, sequelize } = require("./database/config");

const ADMIN = {
  nombre: "Pancracio",
  apellido: "Eutaradobio",
  correo: "elpancradelpueblo@gmail.com",
};

const solicitarPassword = () => new Promise((resolve, reject) => {
  const { stdin, stdout } = process;
  if (!stdin.isTTY || typeof stdin.setRawMode !== "function") {
    reject(new Error("Ejecute este comando desde una terminal interactiva."));
    return;
  }

  let password = "";
  const restaurarTerminal = () => {
    stdin.off("data", procesarEntrada);
    stdin.setRawMode(false);
    stdin.pause();
    stdout.write("\n");
  };
  const procesarEntrada = (entrada) => {
    for (const caracter of entrada) {
      if (caracter === "\u0003" || caracter === "\u0004") {
        restaurarTerminal();
        reject(new Error("Operación cancelada."));
        return;
      }

      if (caracter === "\r" || caracter === "\n") {
        restaurarTerminal();
        resolve(password);
        return;
      }

      if (caracter === "\u007f" || caracter === "\b") {
        password = Array.from(password).slice(0, -1).join("");
      } else {
        password += caracter;
      }
    }
  };

  stdout.write("Contraseña inicial (no se mostrará): ");
  stdin.setEncoding("utf8");
  stdin.setRawMode(true);
  stdin.resume();
  stdin.on("data", procesarEntrada);
});

const crearPrimerAdmin = async () => {
  let password = await solicitarPassword();
  if (password.length < 12) {
    password = "";
    throw new Error("La contraseña inicial debe tener al menos 12 caracteres.");
  }

  try {
    await dbConection();

    const role = await Role.findOne({ where: { rol: "ADMIN_ROLE" } });
    if (!role) {
      throw new Error("No existe ADMIN_ROLE. Ejecute primero npm run seed:roles.");
    }

    const usuarioExistente = await Usuario.findOne({
      where: { correo: ADMIN.correo },
    });
    if (usuarioExistente) {
      throw new Error(
        "Ya existe una cuenta con ese correo. No se modificó ningún usuario.",
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);
    await Usuario.create({
      ...ADMIN,
      password: passwordHash,
      roleId: role.id,
    });

    console.log("Primer administrador creado correctamente.");
  } finally {
    password = "";
    await sequelize.close();
  }
};

crearPrimerAdmin().catch((error) => {
  console.error("No se pudo crear el primer administrador:", error.message);
  process.exitCode = 1;
});
