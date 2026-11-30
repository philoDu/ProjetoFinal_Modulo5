import { Router } from "express";
import validarUsuario from "../middlewares/validarUsuario.js";
import * as controller from "../controllers/usuariosController.js";

const router = Router();

router.get("/", controller.listar);
router.post("/", validarUsuario, controller.criar);
router.get("/:id", controller.buscar);
router.patch("/:id", controller.atualizar);
router.put("/:id", validarUsuario, controller.substituir);
router.delete("/:id", controller.excluir);

export default router;