import { Router } from "express";
import validarUsuario from "../middlewares/validarUsuario.js";
import validarLogin from "../middlewares/validarLogin.js";
import * as controller from "../controllers/authController.js";

const router = Router();

// Rotas públicas: é aqui que o usuário consegue o token
router.post("/registro", validarUsuario, controller.registrar);
router.post("/login", validarLogin, controller.login);

export default router;
