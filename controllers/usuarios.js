const bcrypt = require("bcryptjs");

const Usuario = require("../models/usuario");
const Role = require("../models/role");

const usuariosGet = async (req, res, next) => {
  try {
    const { limite = 5, desde = 0 } = req.query;
    const { count: total, rows: usuarios } = await Usuario.findAndCountAll({
      where: { estado: true },
      include: [{ model: Role, as: "role", attributes: ["rol"] }],
      offset: Number(desde),
      limit: Number(limite),
      order: [["id", "ASC"]],
    });

    return res.status(200).json({
      total,
      usuarios,
    });
  } catch (error) {
    return next(error);
  }
};

const crearUsuario = async (req, res, next, rolNombre) => {
  try {
    const { nombre, apellido, correo, password } = req.body;
    const role = await Role.findOne({ where: { rol: rolNombre } });
    if (!role) {
      return res.status(400).json({
        ok: false,
        msg: "El rol indicado no está registrado",
      });
    }

    const correoExiste = await Usuario.findOne({ where: { correo } });
    if (correoExiste) {
      return res.status(409).json({
        ok: false,
        msg: "Ya existe un usuario con ese correo",
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const creado = await Usuario.create({
      nombre,
      apellido,
      correo,
      password: passwordHash,
      roleId: role.id,
    });
    const usuario = await Usuario.findByPk(creado.id, {
      include: [{ model: Role, as: "role", attributes: ["rol"] }],
    });
    if (!usuario) {
      throw new Error("No se pudo recuperar el usuario recién creado.");
    }

    return res.status(201).json({
      msg: "Usuario creado exitosamente",
      usuario,
    });
  } catch (error) {
    return next(error);
  }
};

const usuariosPost = (req, res, next) => (
  crearUsuario(req, res, next, "USER_ROLE")
);

const usuariosAdminPost = (req, res, next) => (
  crearUsuario(req, res, next, req.body.rol)
);

const usuariosDelete = async (req, res, next) => {
  try {
    const { id } = req.params;
    const usuarioExistente = await Usuario.findByPk(id);

    if (!usuarioExistente) {
      return res.status(404).json({
        ok: false,
        msg: "Usuario no encontrado",
      });
    }

    await usuarioExistente.update({ estado: false });
    const usuario = await Usuario.findByPk(id, {
      include: [{ model: Role, as: "role", attributes: ["rol"] }],
    });
    if (!usuario) {
      return res.status(404).json({
        ok: false,
        msg: "Usuario no encontrado",
      });
    }

    return res.status(200).json({
      msg: "Usuario desactivado exitosamente",
      usuario,
      usuarioAutenticado: req.usuario,
    });
  } catch (error) {
    return next(error);
  }
};

const usuariosPut = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { id: ignoredId, uid, password, google, rol, ...resto } = req.body;

    const role = await Role.findOne({ where: { rol } });
    if (!role) {
      return res.status(400).json({
        ok: false,
        msg: "El rol indicado no está registrado",
      });
    }

    if (password) {
      resto.password = await bcrypt.hash(password, 10);
    }

    resto.roleId = role.id;
    const usuarioExistente = await Usuario.findByPk(id);

    if (!usuarioExistente) {
      return res.status(404).json({
        ok: false,
        msg: "Usuario no encontrado",
      });
    }

    await usuarioExistente.update(resto);
    const usuario = await Usuario.findByPk(id, {
      include: [{ model: Role, as: "role", attributes: ["rol"] }],
    });
    if (!usuario) {
      return res.status(404).json({
        ok: false,
        msg: "Usuario no encontrado",
      });
    }

    return res.status(200).json({
      msg: "Usuario actualizado exitosamente",
      usuario,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  usuariosGet,
  usuariosPost,
  usuariosAdminPost,
  usuariosDelete,
  usuariosPut,
};
