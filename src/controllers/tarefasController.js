import * as tarefasService from "../services/tarefasService.js";

export async function listar(_req, res) {
  res.json(await tarefasService.listar());
}

export async function listarPorUsuario(req, res) {
  res.json(await tarefasService.listarPorUsuario(req.params.usuarioId));
}

export async function buscar(req, res) {
  res.json(await tarefasService.buscarPorId(req.params.id));
}

export async function criar(req, res) {
  // RN02: o criador é o usuário do token (req.usuarioId, do autenticar)
  const tarefa = await tarefasService.criar(req.body, req.usuarioId);
  res.status(201).json(tarefa);
}

// O usuário do token vai junto: quem conclui sem responsável é atribuído (RN18)
export async function atualizar(req, res) {
  const { id } = req.params;
  res.json(await tarefasService.atualizar(id, req.body, req.usuarioId));
}

export async function substituir(req, res) {
  const { id } = req.params;
  res.json(await tarefasService.substituir(id, req.body, req.usuarioId));
}

export async function excluir(req, res) {
  await tarefasService.excluir(req.params.id);
  res.status(204).send();
}
