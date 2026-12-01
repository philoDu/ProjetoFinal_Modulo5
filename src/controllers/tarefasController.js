import { pipeline } from "node:stream/promises";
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

// O Multer deixa um arquivo em req.file (rota /anexo) ou vários em
// req.files (rota /anexos)
export async function adicionarAnexos(req, res) {
  const arquivos = req.file ? [req.file] : req.files;
  const tarefa = await tarefasService.adicionarAnexos(
    req.params.id,
    arquivos,
    req.usuarioId,
  );
  res.status(201).json(tarefa);
}

export async function baixarAnexo(req, res) {
  const { anexo, conteudo } = await tarefasService.abrirAnexo(
    req.params.id,
    req.params.anexoId,
  );
  res.set({
    "Content-Type": anexo.tipo,
    "Content-Length": anexo.tamanho,
    // attachment: o navegador baixa o arquivo (filename* aceita acentos)
    "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(anexo.nomeOriginal)}`,
    // Impede o navegador de "adivinhar" outro tipo para o conteúdo
    "X-Content-Type-Options": "nosniff",
  });
  // pipeline: envia o arquivo em pedaços, do GridFS direto para a resposta
  await pipeline(conteudo, res);
}

export async function removerAnexo(req, res) {
  res.json(
    await tarefasService.removerAnexo(req.params.id, req.params.anexoId),
  );
}
