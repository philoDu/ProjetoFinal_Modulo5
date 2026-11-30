import * as usuariosService from "../services/usuariosService.js";

export async function listar(_req, res) {
  res.json(await usuariosService.listar());
}

export async function buscar(req, res) {
  res.json(await usuariosService.buscarPorId(req.params.id));
}

export async function criar(req, res) {
  res.status(201).json(await usuariosService.criar(req.body));
}

export async function atualizar(req, res) {
  res.json(await usuariosService.atualizar(req.params.id, req.body));
}

export async function substituir(req, res) {
  res.json(await usuariosService.substituir(req.params.id, req.body));
}

export async function excluir(req, res) {
  await usuariosService.excluir(req.params.id);
  res.status(204).send();
}