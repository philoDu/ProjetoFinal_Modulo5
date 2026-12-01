import * as usuariosService from "../services/usuariosService.js";

export async function listar(_req, res) {
  res.json(await usuariosService.listar());
}

export async function buscar(req, res) {
  res.json(await usuariosService.buscarPorId(req.params.id));
}

// RN17: o service recebe o usuário logado para conferir se é o próprio
export async function atualizar(req, res) {
  const { id } = req.params;
  res.json(await usuariosService.atualizar(id, req.body, req.usuarioId));
}

export async function substituir(req, res) {
  const { id } = req.params;
  res.json(await usuariosService.substituir(id, req.body, req.usuarioId));
}

export async function excluir(req, res) {
  await usuariosService.excluir(req.params.id, req.usuarioId);
  res.status(204).send();
}