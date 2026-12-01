import mongoose from "mongoose";
import request from "supertest";
import app from "../app.js";
import { env } from "../config/env.js";

// Supertest: faz requisições HTTP direto no app do Express, sem precisar
// ligar o servidor numa porta. Por isso o app.js é separado do server.js.
export const api = () => request(app);

export async function conectar() {
  // Trava de segurança: limpar() apaga tudo, então só num banco *_test
  if (!env.mongodbUri.includes("_test")) {
    throw new Error(`Os testes só rodam num banco *_test: ${env.mongodbUri}`);
  }
  await mongoose.connect(env.mongodbUri, { serverSelectionTimeoutMS: 5000 });
}

// Esvazia todas as coleções (inclusive as do GridFS), mantendo os índices
export async function limpar() {
  const colecoes = await mongoose.connection.db.collections();
  for (const colecao of colecoes) await colecao.deleteMany({});
}

export async function desconectar() {
  await mongoose.disconnect();
}

// Cadastra um usuário novo e devolve o token pronto para o cabeçalho
let sequencia = 0;
export async function criarSessao(nome = "Pessoa de Teste") {
  sequencia += 1;
  const resposta = await api()
    .post("/auth/registro")
    .send({ nome, email: `pessoa${sequencia}@teste.com`, senha: "senha123" });
  return {
    usuario: resposta.body.usuario,
    auth: { Authorization: `Bearer ${resposta.body.token}` },
  };
}
