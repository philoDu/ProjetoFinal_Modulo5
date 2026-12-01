import { Router } from "express";
import validarUsuario from "../middlewares/validarUsuario.js";
import validarLogin from "../middlewares/validarLogin.js";
import * as controller from "../controllers/authController.js";

const router = Router();

// Rotas públicas: é aqui que o usuário consegue o token.
// Os comentários @openapi abaixo viram a documentação em /docs.

/**
 * @openapi
 * /auth/registro:
 *   post:
 *     tags: [Autenticação]
 *     summary: Cadastra um usuário e já devolve o token
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [nome, email, senha]
 *             properties:
 *               nome: { type: string, example: Felipe Duarte }
 *               email: { type: string, example: felipe@email.com }
 *               senha: { type: string, minLength: 6, example: "123456" }
 *     responses:
 *       201:
 *         description: Usuário criado; a resposta já traz o token
 *         content:
 *           application/json:
 *             schema: { $ref: "#/components/schemas/Sessao" }
 *       400: { $ref: "#/components/responses/DadosInvalidos" }
 *       409:
 *         description: E-mail já cadastrado
 *         content:
 *           application/json:
 *             schema: { $ref: "#/components/schemas/Erro" }
 *             example: { erro: Já existe um usuário com este e-mail. }
 */
router.post("/registro", validarUsuario, controller.registrar);

/**
 * @openapi
 * /auth/login:
 *   post:
 *     tags: [Autenticação]
 *     summary: Confere e-mail e senha e devolve um token
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, senha]
 *             properties:
 *               email: { type: string, example: felipe@email.com }
 *               senha: { type: string, example: "123456" }
 *     responses:
 *       200:
 *         description: Login feito
 *         content:
 *           application/json:
 *             schema: { $ref: "#/components/schemas/Sessao" }
 *       400: { $ref: "#/components/responses/DadosInvalidos" }
 *       401:
 *         description: E-mail não cadastrado ou senha errada (mesma mensagem)
 *         content:
 *           application/json:
 *             schema: { $ref: "#/components/schemas/Erro" }
 *             example: { erro: E-mail ou senha incorretos. }
 */
router.post("/login", validarLogin, controller.login);

export default router;
