const express = require('express');
const cors = require('cors');
const { dbConection } = require('../database/config');
const { notFound, manejarErrores } = require('../middleware/manejar-errores');

class Server{

    constructor(){
        this.app = express();
        this.port = process.env.PORT || 8080;

        this.usuariosPath = "/api/usuarios";
        this.personajesPath = "/api/personajes";
        this.authPath = "/api/auth";

        // Middlewares: una funcion que se ejecuta antes de llamar el controlador o seguir con las ejecuciones de las peticinoes
        this.middlewares();

        // Rutas de mi aplicacion
        this.routes();
    }

    middlewares(){
        // CORS
        this.app.use(cors());

        // Lectura y parseo del body
        this.app.use(express.json());

        // Directorio publico
        this.app.use(express.static("public"));
    }

    routes(){
        this.app.use(this.authPath, require("../routes/auth"));

        this.app.use(this.usuariosPath, require("../routes/usuarios"));

        this.app.use(this.personajesPath, require("../routes/personajes"));

        this.app.use(notFound);
        this.app.use(manejarErrores);
    }

    async listen(){
        try {
            await dbConection();
            this.app.listen(this.port, () => {
                console.log("mmorpg-core-api escuchando en puerto:", this.port);
            });
        } catch (error) {
            console.error(error);
            process.exitCode = 1;
        }
    }

}

module.exports = Server;