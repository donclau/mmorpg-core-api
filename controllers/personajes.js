const Personaje = require("../models/personaje");
const Usuario = require("../models/usuario");

const personajesGet = async (req, res, next) => {
  try {
    const { limite = 5, desde = 0 } = req.query;
    const { count: total, rows: personajes } = await Personaje.findAndCountAll({
      offset: Number(desde),
      limit: Number(limite),
      order: [["id_personaje", "ASC"]],
    });

    return res.status(200).json({ total, personajes });
  } catch (error) {
    return next(error);
  }
};

const personajesPorUsuarioGet = async (req, res, next) => {
  try {
    const { id } = req.params;
    const usuario = await Usuario.findByPk(id, {
      attributes: ["id", "estado"],
    });

    if (!usuario || !usuario.estado) {
      return res.status(404).json({
        ok: false,
        msg: "Usuario no encontrado",
      });
    }

    const { limite = 5, desde = 0 } = req.query;
    const { count: total, rows: personajes } = await Personaje.findAndCountAll({
      where: { id },
      offset: Number(desde),
      limit: Number(limite),
      order: [["id_personaje", "ASC"]],
    });

    return res.status(200).json({ total, personajes });
  } catch (error) {
    return next(error);
  }
};

const personajesPost = async (req, res, next) => {
  try {
    const { id, nombre_personaje, nivel, cantidad_oro } = req.body;
    const usuario = await Usuario.findByPk(id, {
      attributes: ["id", "estado"],
    });

    if (!usuario || !usuario.estado) {
      return res.status(404).json({
        ok: false,
        msg: "Usuario no encontrado",
      });
    }

    const personaje = await Personaje.create({
      id,
      nombre_personaje,
      nivel,
      cantidad_oro,
    });

    return res.status(201).json({
      msg: "Personaje creado exitosamente",
      personaje,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  personajesGet,
  personajesPorUsuarioGet,
  personajesPost,
};
