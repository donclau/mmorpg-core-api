const { Router } = require("express");
const { body, param, query } = require("express-validator");
const { validarCampos, validarJWT, esAdminRole } = require("../middleware");
const {
  personajesGet,
  personajesPorUsuarioGet,
  personajesPost,
} = require("../controllers/personajes");

const MAX_UNSIGNED_INTEGER = 4294967295;
const router = Router();

const validarPaginacion = [
  query("limite")
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage("limite debe ser un entero entre 1 y 100")
    .toInt(),
  query("desde")
    .optional()
    .isInt({ min: 0 })
    .withMessage("desde debe ser un entero mayor o igual a cero")
    .toInt(),
  validarCampos,
];

router.get("/", validarPaginacion, personajesGet);

router.get("/usuario/:id", [
  param("id")
    .isInt({ min: 1, max: MAX_UNSIGNED_INTEGER })
    .withMessage("El ID del usuario debe ser un entero positivo")
    .toInt(),
  ...validarPaginacion,
], personajesPorUsuarioGet);

router.post("/", [
  validarJWT,
  esAdminRole,
  body("id")
    .isInt({ min: 1, max: MAX_UNSIGNED_INTEGER })
    .withMessage("El ID del usuario debe ser un entero positivo")
    .toInt(),
  body("nombre_personaje")
    .isString()
    .trim()
    .notEmpty()
    .isLength({ max: 100 })
    .withMessage("nombre_personaje debe tener entre 1 y 100 caracteres"),
  body("nivel")
    .isInt({ min: 1, max: MAX_UNSIGNED_INTEGER })
    .withMessage("nivel debe ser un entero positivo"),
  body("cantidad_oro")
    .isInt({ min: 0, max: MAX_UNSIGNED_INTEGER })
    .withMessage("cantidad_oro debe ser un entero mayor o igual a cero"),
  validarCampos,
], personajesPost);

module.exports = router;
