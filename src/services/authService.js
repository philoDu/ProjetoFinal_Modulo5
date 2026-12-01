import bcrypt from "bcryptjs";
import { usuariosRepository } from "../repositories/usuariosMongoRepository.js";
import * as usuariosService from "./usuariosService.js";
import { AppError } from "../utils/AppError.js";
import { gerarToken } from "../utils/token.js";
import { enviarBoasVindas } from "./emailService.js";
import { SENHA_MIN, SENHA_MAX_BYTES } from "../constants/usuario.js";

// Custo do bcrypt: cada +1 dobra o tempo do hash (10 ≈ 100 ms)
const RODADAS_BCRYPT = 10;

function validarSenha(senha) {
  if (typeof senha !== "string" || senha === "") {
    throw new AppError("A senha é obrigatória.");
  }
  if (senha.length < SENHA_MIN) {
    throw new AppError(`A senha deve ter no mínimo ${SENHA_MIN} caracteres.`);
  }
  // Buffer.byteLength conta bytes: letras acentuadas ocupam 2
  if (Buffer.byteLength(senha) > SENHA_MAX_BYTES) {
    throw new AppError("A senha é longa demais.");
  }
}

// Resposta do registro e do login: o front entra logado com ela
function sessao(usuario) {
  return {
    token: gerarToken(usuario.id),
    usuario: { id: usuario.id, nome: usuario.nome, email: usuario.email },
  };
}

export async function registrar(dados) {
  validarSenha(dados?.senha);
  const hash = await bcrypt.hash(dados.senha, RODADAS_BCRYPT);
  const usuario = await usuariosService.criar(dados, hash);
  // Não espera: o e-mail nunca atrasa nem quebra o cadastro
  enviarBoasVindas(usuario);
  return sessao(usuario);
}

export async function login(dados) {
  const email = String(dados?.email ?? "").trim().toLowerCase();
  const usuario = await usuariosRepository.buscarComSenha(email);
  // Mesma mensagem para e-mail inexistente e senha errada, para não revelar
  // quais e-mails estão cadastrados. Usuário sem senha (cadastrado antes da
  // entrega 5) também não entra.
  const senhaConfere =
    usuario?.senha && (await bcrypt.compare(dados.senha, usuario.senha));
  if (!senhaConfere) {
    throw new AppError("E-mail ou senha incorretos.", 401);
  }
  return sessao(usuario);
}
