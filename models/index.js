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

Role.hasMany(Usuario, { as: "usuarios", foreignKey: { name: "roleId", field: "role_id", allowNull: false } });
Usuario.belongsTo(Role, { as: "role", foreignKey: { name: "roleId", field: "role_id", allowNull: false } });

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
};
