import { usuariosRepository } from "../repositories/usuariosMongoRepository.js";
import { tarefasRepository } from "../repositories/tarefasMongoRepository.js";
import { AppError } from "../utils/AppError.js";
import { FORMATO_EMAIL } from "../constants/usuario.js";

const CAMPOS_EDITAVEIS = ["nome", "email"];

function filtrarCampos(dados) {
  return Object.fromEntries(
    Object.entries(dados ?? {}).filter(([campo]) =>
      CAMPOS_EDITAVEIS.includes(campo),
    ),
  );
}

function normalizar(usuario) {
  if (typeof usuario.nome === "string") {
    usuario.nome = usuario.nome.trim();
  }
  if (typeof usuario.email === "string") {
    usuario.email = usuario.email.trim().toLowerCase();
  }
  return usuario;
}

function validar(usuario) {
  if (typeof usuario.nome !== "string" || usuario.nome === "") {
    throw new AppError("O nome é obrigatório.");
  }
  if (typeof usuario.email !== "string" || usuario.email === "") {
    throw new AppError("O e-mail é obrigatório.");
  }
  if (!FORMATO_EMAIL.test(usuario.email)) {
    throw new AppError("E-mail inválido.");
  }
}

async function garantirEmailUnico(email, idAtual) {
  const existente = await usuariosRepository.buscarPorEmail(email);
  if (existente && existente.id !== idAtual) {
    throw new AppError("Já existe um usuário com este e-mail.", 409);
  }
}

export async function listar() {
  return usuariosRepository.listar();
}

export async function buscarPorId(id) {
  const usuario = await usuariosRepository.buscarPorId(id);
  if (!usuario) throw new AppError("Usuário não encontrado.", 404);
  return usuario;
}

// Chamado só pelo registro (authService), que já gerou o hash da senha.
// A senha fica fora dos CAMPOS_EDITAVEIS: nunca vem direto do cliente.
export async function criar(dados, senhaHash) {
  const usuario = filtrarCampos(dados);
  normalizar(usuario);
  validar(usuario);
  await garantirEmailUnico(usuario.email);
  return usuariosRepository.criar({ ...usuario, senha: senhaHash });
}

// Valida e grava a nova versão de um usuário que já existe
async function salvar(id, usuario) {
  normalizar(usuario);
  validar(usuario);
  await garantirEmailUnico(usuario.email, id);
  const salvo = await usuariosRepository.atualizar(id, usuario);
  // O usuário pode ter sido excluído entre a busca e a gravação
  if (!salvo) throw new AppError("Usuário não encontrado.", 404);
  return salvo;
}

// RN17: busca o usuário (404 se não existir) e confere se é o próprio
// usuário autenticado (403 se for outra pessoa)
async function buscarProprio(id, usuarioId) {
  const atual = await buscarPorId(id);
  if (atual.id !== usuarioId) {
    throw new AppError("Você só pode alterar o seu próprio usuário.", 403);
  }
  return atual;
}

// PATCH: altera só os campos enviados
export async function atualizar(id, dados, usuarioId) {
  const atual = await buscarProprio(id, usuarioId);
  const usuario = { ...atual, ...filtrarCampos(dados) };
  return salvar(atual.id, usuario);
}

// PUT: substitui o usuário; nome e email precisam vir no corpo
export async function substituir(id, dados, usuarioId) {
  const atual = await buscarProprio(id, usuarioId);
  const usuario = filtrarCampos(dados);
  return salvar(atual.id, usuario);
}

export async function excluir(id, usuarioId) {
  await buscarProprio(id, usuarioId);
  // RN16: não deixar tarefas apontando para um usuário inexistente
  if (await tarefasRepository.existeComUsuario(id)) {
    throw new AppError(
      "O usuário tem tarefas (como criador ou responsável) e não pode ser excluído.",
      409,
    );
  }
  const excluiu = await usuariosRepository.excluir(id);
  if (!excluiu) throw new AppError("Usuário não encontrado.", 404);
}