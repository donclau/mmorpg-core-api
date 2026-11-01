require("dotenv").config();

const bcrypt = require("bcryptjs");
const Role = require("./models/role");
const Usuario = require("./models/usuario");
const { dbConection, sequelize } = require("./database/config");

const nombres = [
  "Agustina", "Alejandro", "Camila", "Diego", "Florencia", "Gabriel",
  "Lucia", "Mateo", "Milagros", "Nicolas", "Sofia", "Tomas",
  "Valentina", "Benjamin", "Catalina", "Facundo", "Julieta", "Lautaro",
  "Renata", "Santiago", "Daniela", "Eduardo", "Fernanda", "Joaquin",
  "Mariana", "Pablo", "Paola", "Rodrigo", "Sebastian", "Thiago",
  "Ariana", "Bautista", "Candela", "Dante", "Emilia", "Franco",
  "Guadalupe", "Ignacio", "Josefina", "Kevin", "Lola", "Martina",
  "Nahuel", "Olivia", "Pedro", "Rocio", "Salvador", "Tiziana",
  "Ulises", "Victoria", "Abril", "Bruno", "Clara", "Dario",
  "Elena", "Felipe", "Greta", "Hugo", "Ines", "Juan", "Kiara",
  "Leon", "Mora", "Noelia", "Octavio", "Pilar", "Ramiro", "Selena",
  "Valentin", "Zoe", "Alma", "Baltasar", "Ciro", "Delfina", "Esteban",
  "Francesca", "Gonzalo", "Helena", "Ismael", "Jazmin", "Lorenzo",
  "Malena", "Nina", "Oriana", "Patricio", "Rita", "Santino",
  "Trinidad", "Uma", "Violeta", "Adrian", "Bianca", "Cesar",
  "Dolores", "Elias", "Fabiola", "Gael", "Irina", "Leandro", "Micaela",
];

const apellidos = [
  "Alvarez", "Benitez", "Castro", "Diaz", "Fernandez", "Flores",
  "Gonzalez", "Herrera", "Jimenez", "Lopez", "Mamani", "Mendoza",
  "Morales", "Perez", "Quispe", "Ramirez", "Rojas", "Romero",
  "Sanchez", "Torres", "Vargas", "Vasquez", "Aguirre", "Cabrera",
  "Cardozo", "Gutierrez", "Medina", "Silva", "Suarez", "Villalba",
  "Acosta", "Acuna", "Arce", "Arias", "Barrios", "Blanco", "Bravo",
  "Bustos", "Caceres", "Calvo", "Campos", "Cano", "Carrizo", "Casas",
  "Correa", "Costa", "Cruz", "Dominguez", "Escobar", "Farias",
  "Figueroa", "Franco", "Garcia", "Gomez", "Ibarra", "Juarez", "Luna",
  "Maldonado", "Marquez", "Miranda", "Molina", "Montoya", "Navarro",
  "Nunez", "Ojeda", "Ortiz", "Otero", "Palacios", "Paz", "Pereyra",
  "Ponce", "Quiroga", "Rios", "Salas", "Sosa", "Toledo", "Vera",
  "Zamora", "Zarate", "Choque", "Condori", "Huanca", "Apaza",
  "Chambi", "Callisaya", "Yucra", "Nina", "Quisbert", "Ticona",
  "Colque", "Catari", "Huallpa", "Huarachi", "Larico", "Suni", "Poma",
  "Ccama", "Ccori", "Ccanto", "Cusi", "Yupanqui", "Huaman", "Huamani",
  "Chura", "Cahuana", "Ccallo", "Ccasa", "Sucso", "Pari", "Huaraca",
  "Huayta", "Paucara", "Sucari", "Ccopa",
];

const crearUsuarios = async () => {
  try {
    await dbConection();
    const role = await Role.findOne({ where: { rol: "USER_ROLE" } });
    if (!role) {
      throw new Error("No existe USER_ROLE. Ejecute primero createDocumentsForRole.js.");
    }

    const password = await bcrypt.hash("User1234!", 10);
    const usuarios = Array.from({ length: 300 }, (_, indice) => {
      const nombre = nombres[indice % nombres.length];
      const apellido = apellidos[indice % apellidos.length];
      const dominio = indice % 2 === 0 ? "gmail.com" : "hotmail.com";
      const correo = `${nombre.toLowerCase()}.${apellido.toLowerCase()}${String(indice + 1).padStart(3, "0")}@${dominio}`;

      return {
        nombre,
        apellido,
        correo,
        password,
        roleId: role.id,
      };
    });

    await Usuario.bulkCreate(usuarios, { ignoreDuplicates: true });
    console.log("Se procesaron 300 usuarios con rol USER_ROLE (los correos existentes se conservan).");
    console.log("Contraseña inicial para los usuarios nuevos: User1234!");
  } finally {
    await sequelize.close();
  }
};

crearUsuarios().catch((error) => {
  console.error("No se pudieron crear los usuarios:", error);
  process.exitCode = 1;
});
