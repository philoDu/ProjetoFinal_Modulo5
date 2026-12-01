import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

// O token leva só o id do usuário ("sub", de subject, nome padrão do JWT).
// Nome e e-mail podem mudar; o id não.
export function gerarToken(usuarioId) {
  return jwt.sign({ sub: usuarioId }, env.jwtSecret, {
    expiresIn: env.jwtExpira,
  });
}

// Devolve o conteúdo do token; lança erro se ele for inválido ou expirado
export function verificarToken(token) {
  return jwt.verify(token, env.jwtSecret);
}
