const assert = require("node:assert/strict");
const { test } = require("node:test");
const { Personaje, Role, Usuario } = require("../models");
const ensureUserSurnameColumn = require("../database/ensure-user-surname-column");

test("relates users to roles", () => {
  assert.equal(Role.getTableName(), "roles");
  assert.equal(Usuario.getTableName(), "usuarios");
  assert.equal(Usuario.rawAttributes.roleId.field, "role_id");
  assert.equal(Usuario.associations.role.foreignKey, "roleId");
});

test("relates multiple characters to one user", () => {
  assert.equal(Personaje.getTableName(), "personajes");
  assert.equal(Personaje.primaryKeyAttribute, "id_personaje");
  assert.equal(Personaje.associations.usuario.foreignKey, "id");
  assert.equal(Usuario.associations.personajes.foreignKey, "id");
});

test("serializes users without passwords or database foreign keys", () => {
  const usuario = Usuario.build({
    id: 12,
    nombre: "Ana Ejemplo",
    apellido: "Quispe",
    correo: "ana@example.com",
    password: "hash-secreto",
    imagen: null,
    roleId: 2,
    estado: true,
    google: false,
  }, { isNewRecord: false });
  usuario.setDataValue("role", { rol: "USER_ROLE" });

  assert.deepEqual(JSON.parse(JSON.stringify(usuario)), {
    nombre: "Ana Ejemplo",
    apellido: "Quispe",
    correo: "ana@example.com",
    estado: true,
    imagen: null,
    google: false,
    rol: "USER_ROLE",
    uid: 12,
  });
});

test("adds the surname column to existing user tables when missing", async () => {
  let addedColumn;
  const sequelize = {
    getQueryInterface: () => ({
      describeTable: async () => ({ nombre: {}, correo: {} }),
      addColumn: async (...args) => {
        addedColumn = args;
      },
    }),
  };

  await ensureUserSurnameColumn(sequelize);

  assert.equal(addedColumn[0], "usuarios");
  assert.equal(addedColumn[1], "apellido");
  assert.equal(addedColumn[2].allowNull, true);
});

test("does not recreate the surname column when it already exists", async () => {
  let addColumnCalled = false;
  const sequelize = {
    getQueryInterface: () => ({
      describeTable: async () => ({ apellido: {} }),
      addColumn: async () => {
        addColumnCalled = true;
      },
    }),
  };

  await ensureUserSurnameColumn(sequelize);

  assert.equal(addColumnCalled, false);
});
