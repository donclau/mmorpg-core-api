const { DataTypes } = require("sequelize");
const { sequelize } = require("../database/config");

const Role = sequelize.define("Role", {
  id: {
    type: DataTypes.INTEGER.UNSIGNED,
    autoIncrement: true,
    primaryKey: true,
  },
  rol: {
    type: DataTypes.STRING(30),
    allowNull: false,
    unique: true,
  },
}, {
  tableName: "roles",
  timestamps: false,
});

const Usuario = sequelize.define("Usuario", {
  id: {
    type: DataTypes.INTEGER.UNSIGNED,
    autoIncrement: true,
    primaryKey: true,
  },
  nombre: {
    type: DataTypes.STRING(100),
    allowNull: false,
  },
  apellido: {
    type: DataTypes.STRING(100),
    allowNull: true,
  },
  correo: {
    type: DataTypes.STRING(254),
    allowNull: false,
    unique: true,
  },
  password: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  imagen: DataTypes.STRING(500),
  estado: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
  },
  google: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false,
  },
}, {
  tableName: "usuarios",
  timestamps: false,
});

const Personaje = sequelize.define("Personaje", {
  id_personaje: {
    type: DataTypes.INTEGER.UNSIGNED,
    autoIncrement: true,
    primaryKey: true,
  },
  id: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: false,
  },
  nombre_personaje: {
    type: DataTypes.STRING(100),
    allowNull: false,
  },
  nivel: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: false,
  },
  cantidad_oro: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: false,
  },
}, {
  tableName: "personajes",
  timestamps: false,
  indexes: [{ fields: ["id"] }],
});

Role.hasMany(Usuario, { as: "usuarios", foreignKey: { name: "roleId", field: "role_id", allowNull: false } });
Usuario.belongsTo(Role, { as: "role", foreignKey: { name: "roleId", field: "role_id", allowNull: false } });
Usuario.hasMany(Personaje, { as: "personajes", foreignKey: { name: "id", field: "id", allowNull: false } });
Personaje.belongsTo(Usuario, { as: "usuario", foreignKey: { name: "id", field: "id", allowNull: false } });

Usuario.prototype.toJSON = function toJSON() {
  const usuario = this.get({ plain: true });
  const { id, roleId, role, password, ...datos } = usuario;
  return {
    ...datos,
    ...(role && { rol: role.rol }),
    uid: id,
  };
};
Object.defineProperty(Usuario.prototype, "rol", {
  get() {
    return this.role && this.role.rol;
  },
});

module.exports = {
  Role,
  Usuario,
  Personaje,
};
