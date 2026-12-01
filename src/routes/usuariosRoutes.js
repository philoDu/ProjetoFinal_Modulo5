import { Router } from "express";
import validarUsuario from "../middlewares/validarUsuario.js";
import * as controller from "../controllers/usuariosController.js";

const router = Router();

// Todas exigem token (o app.js aplica o autenticar antes deste router).
// Usuários são criados pelo /auth/registro.

/**
 * @openapi
 * /usuarios:
 *   get:
 *     tags: [Usuários]
 *     summary: Lista os usuários, em ordem de nome
 *     responses:
 *       200:
 *         description: Lista de usuários (sem a senha)
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items: { $ref: "#/components/schemas/Usuario" }
 *       401: { $ref: "#/components/responses/NaoAutenticado" }
 */
router.get("/", controller.listar);

/**
 * @openapi
 * /usuarios/{id}:
 *   get:
 *     tags: [Usuários]
 *     summary: Busca um usuário
 *     parameters:
 *       - $ref: "#/components/parameters/idUsuario"
 *     responses:
 *       200:
 *         description: O usuário
 *         content:
 *           application/json:
 *             schema: { $ref: "#/components/schemas/Usuario" }
 *       401: { $ref: "#/components/responses/NaoAutenticado" }
 *       404: { $ref: "#/components/responses/UsuarioNaoEncontrado" }
 *   patch:
 *     tags: [Usuários]
 *     summary: Atualiza só os campos enviados (só o próprio usuário, RN17)
 *     parameters:
 *       - $ref: "#/components/parameters/idUsuario"
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               nome: { type: string }
 *               email: { type: string }
 *     responses:
 *       200:
 *         description: Usuário atualizado
 *         content:
 *           application/json:
 *             schema: { $ref: "#/components/schemas/Usuario" }
 *       400: { $ref: "#/components/responses/DadosInvalidos" }
 *       401: { $ref: "#/components/responses/NaoAutenticado" }
 *       403:
 *         description: Tentativa de alterar outro usuário (RN17)
 *       404: { $ref: "#/components/responses/UsuarioNaoEncontrado" }
 *       409:
 *         description: E-mail já usado por outro usuário
 *   put:
 *     tags: [Usuários]
 *     summary: Substitui o usuário (nome e email obrigatórios; só o próprio)
 *     parameters:
 *       - $ref: "#/components/parameters/idUsuario"
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [nome, email]
 *             properties:
 *               nome: { type: string }
 *               email: { type: string }
 *     responses:
 *       200:
 *         description: Usuário substituído
 *         content:
 *           application/json:
 *             schema: { $ref: "#/components/schemas/Usuario" }
 *       400: { $ref: "#/components/responses/DadosInvalidos" }
 *       401: { $ref: "#/components/responses/NaoAutenticado" }
 *       403:
 *         description: Tentativa de alterar outro usuário (RN17)
 *       404: { $ref: "#/components/responses/UsuarioNaoEncontrado" }
 *       409:
 *         description: E-mail já usado por outro usuário
 *   delete:
 *     tags: [Usuários]
 *     summary: Exclui o próprio usuário, se ele não tiver tarefas
 *     parameters:
 *       - $ref: "#/components/parameters/idUsuario"
 *     responses:
 *       204:
 *         description: Excluído
 *       401: { $ref: "#/components/responses/NaoAutenticado" }
 *       403:
 *         description: Tentativa de excluir outro usuário (RN17)
 *       404: { $ref: "#/components/responses/UsuarioNaoEncontrado" }
 *       409:
 *         description: O usuário criou tarefas ou é responsável por alguma (RN16)
 */
router.get("/:id", controller.buscar);
router.patch("/:id", controller.atualizar);
router.put("/:id", validarUsuario, controller.substituir);
router.delete("/:id", controller.excluir);

export default router;
