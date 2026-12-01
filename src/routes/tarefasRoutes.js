import { Router } from "express";
import validarTarefa from "../middlewares/validarTarefa.js";
import {
  receberAnexo,
  receberAnexos,
} from "../middlewares/receberAnexos.js";
import * as controller from "../controllers/tarefasController.js";

const router = Router();

// Todas exigem token (o app.js aplica o autenticar antes deste router).
// Os comentários @openapi abaixo viram a documentação em /docs.

/**
 * @openapi
 * /tarefas:
 *   get:
 *     tags: [Tarefas]
 *     summary: Lista todas as tarefas, das mais novas para as mais antigas
 *     responses:
 *       200:
 *         description: Lista de tarefas
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items: { $ref: "#/components/schemas/Tarefa" }
 *       401: { $ref: "#/components/responses/NaoAutenticado" }
 *   post:
 *     tags: [Tarefas]
 *     summary: Cria uma tarefa (o criador é o usuário do token, RN02)
 *     description: >
 *       Só o título é obrigatório (RN01); os demais campos têm padrão (RN03).
 *       Para criar já concluída, valem as regras de conclusão (RN14 e RN18).
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: "#/components/schemas/TarefaEntrada" }
 *           example: { titulo: Corrigir login, tipo: bug, prioridade: alta, pontos: 2.5 }
 *     responses:
 *       201:
 *         description: Tarefa criada
 *         content:
 *           application/json:
 *             schema: { $ref: "#/components/schemas/Tarefa" }
 *       400: { $ref: "#/components/responses/DadosInvalidos" }
 *       401: { $ref: "#/components/responses/NaoAutenticado" }
 */
router.get("/", controller.listar);
router.post("/", validarTarefa, controller.criar);

/**
 * @openapi
 * /tarefas/usuario/{usuarioId}:
 *   get:
 *     tags: [Tarefas]
 *     summary: Lista as tarefas criadas por um usuário
 *     parameters:
 *       - name: usuarioId
 *         in: path
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Tarefas criadas pelo usuário
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items: { $ref: "#/components/schemas/Tarefa" }
 *       401: { $ref: "#/components/responses/NaoAutenticado" }
 *       404: { $ref: "#/components/responses/UsuarioNaoEncontrado" }
 */
router.get("/usuario/:usuarioId", controller.listarPorUsuario);

/**
 * @openapi
 * /tarefas/{id}:
 *   get:
 *     tags: [Tarefas]
 *     summary: Busca uma tarefa
 *     parameters:
 *       - $ref: "#/components/parameters/idTarefa"
 *     responses:
 *       200:
 *         description: A tarefa
 *         content:
 *           application/json:
 *             schema: { $ref: "#/components/schemas/Tarefa" }
 *       401: { $ref: "#/components/responses/NaoAutenticado" }
 *       404: { $ref: "#/components/responses/TarefaNaoEncontrada" }
 *   patch:
 *     tags: [Tarefas]
 *     summary: Atualiza só os campos enviados
 *     description: >
 *       Para concluir (status "concluida"), solução, pontos e datas precisam
 *       estar preenchidos (RN14); sem responsável, quem concluiu é atribuído
 *       (RN18). O criador nunca muda (RN02).
 *     parameters:
 *       - $ref: "#/components/parameters/idTarefa"
 *     requestBody:
 *       content:
 *         application/json:
 *           schema: { $ref: "#/components/schemas/TarefaEntrada" }
 *           example: { status: concluida, solucao: Ajuste feito., pontos: 1 }
 *     responses:
 *       200:
 *         description: Tarefa atualizada
 *         content:
 *           application/json:
 *             schema: { $ref: "#/components/schemas/Tarefa" }
 *       400: { $ref: "#/components/responses/DadosInvalidos" }
 *       401: { $ref: "#/components/responses/NaoAutenticado" }
 *       404: { $ref: "#/components/responses/TarefaNaoEncontrada" }
 *   put:
 *     tags: [Tarefas]
 *     summary: Substitui a tarefa (o que não vier volta ao padrão)
 *     parameters:
 *       - $ref: "#/components/parameters/idTarefa"
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: "#/components/schemas/TarefaEntrada" }
 *     responses:
 *       200:
 *         description: Tarefa substituída
 *         content:
 *           application/json:
 *             schema: { $ref: "#/components/schemas/Tarefa" }
 *       400: { $ref: "#/components/responses/DadosInvalidos" }
 *       401: { $ref: "#/components/responses/NaoAutenticado" }
 *       404: { $ref: "#/components/responses/TarefaNaoEncontrada" }
 *   delete:
 *     tags: [Tarefas]
 *     summary: Exclui a tarefa, os vínculos com ela (RN11) e os anexos (RN20)
 *     parameters:
 *       - $ref: "#/components/parameters/idTarefa"
 *     responses:
 *       204:
 *         description: Excluída
 *       401: { $ref: "#/components/responses/NaoAutenticado" }
 *       404: { $ref: "#/components/responses/TarefaNaoEncontrada" }
 */
router.get("/:id", controller.buscar);
router.patch("/:id", controller.atualizar);
router.put("/:id", validarTarefa, controller.substituir);
router.delete("/:id", controller.excluir);

// Anexos (entrega 6): um arquivo no campo "arquivo" ou vários em "arquivos"

/**
 * @openapi
 * /tarefas/{id}/anexo:
 *   post:
 *     tags: [Anexos]
 *     summary: Anexa um arquivo (imagem, PDF ou texto, até 5 MB; RN19)
 *     parameters:
 *       - $ref: "#/components/parameters/idTarefa"
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [arquivo]
 *             properties:
 *               arquivo: { type: string, format: binary }
 *     responses:
 *       201:
 *         description: Anexo enviado; devolve a tarefa com a lista de anexos
 *         content:
 *           application/json:
 *             schema: { $ref: "#/components/schemas/Tarefa" }
 *       400: { $ref: "#/components/responses/DadosInvalidos" }
 *       401: { $ref: "#/components/responses/NaoAutenticado" }
 *       404: { $ref: "#/components/responses/TarefaNaoEncontrada" }
 */
router.post("/:id/anexo", receberAnexo, controller.adicionarAnexos);

/**
 * @openapi
 * /tarefas/{id}/anexos:
 *   post:
 *     tags: [Anexos]
 *     summary: Anexa vários arquivos (até 5 por vez, 10 por tarefa; RN19)
 *     parameters:
 *       - $ref: "#/components/parameters/idTarefa"
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [arquivos]
 *             properties:
 *               arquivos:
 *                 type: array
 *                 items: { type: string, format: binary }
 *     responses:
 *       201:
 *         description: Anexos enviados; devolve a tarefa com a lista de anexos
 *         content:
 *           application/json:
 *             schema: { $ref: "#/components/schemas/Tarefa" }
 *       400: { $ref: "#/components/responses/DadosInvalidos" }
 *       401: { $ref: "#/components/responses/NaoAutenticado" }
 *       404: { $ref: "#/components/responses/TarefaNaoEncontrada" }
 */
router.post("/:id/anexos", receberAnexos, controller.adicionarAnexos);

/**
 * @openapi
 * /tarefas/{id}/anexos/{anexoId}:
 *   get:
 *     tags: [Anexos]
 *     summary: Baixa o arquivo de um anexo
 *     parameters:
 *       - $ref: "#/components/parameters/idTarefa"
 *       - $ref: "#/components/parameters/idAnexo"
 *     responses:
 *       200:
 *         description: O arquivo (Content-Disposition attachment)
 *         content:
 *           application/octet-stream:
 *             schema: { type: string, format: binary }
 *       401: { $ref: "#/components/responses/NaoAutenticado" }
 *       404:
 *         description: Anexo não encontrado
 *   delete:
 *     tags: [Anexos]
 *     summary: Remove um anexo e o arquivo
 *     parameters:
 *       - $ref: "#/components/parameters/idTarefa"
 *       - $ref: "#/components/parameters/idAnexo"
 *     responses:
 *       200:
 *         description: Anexo removido; devolve a tarefa atualizada
 *         content:
 *           application/json:
 *             schema: { $ref: "#/components/schemas/Tarefa" }
 *       401: { $ref: "#/components/responses/NaoAutenticado" }
 *       404:
 *         description: Anexo não encontrado
 */
router.get("/:id/anexos/:anexoId", controller.baixarAnexo);
router.delete("/:id/anexos/:anexoId", controller.removerAnexo);

export default router;
