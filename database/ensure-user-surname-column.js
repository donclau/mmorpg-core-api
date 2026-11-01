const { DataTypes } = require("sequelize");

const ensureUserSurnameColumn = async (sequelize) => {
  const queryInterface = sequelize.getQueryInterface();
  const columns = await queryInterface.describeTable("usuarios");

  if (!columns.apellido) {
    await queryInterface.addColumn("usuarios", "apellido", {
      type: DataTypes.STRING(100),
      allowNull: true,
    });
  }
};

module.exports = ensureUserSurnameColumn;
