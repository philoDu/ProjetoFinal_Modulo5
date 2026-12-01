import { AppError } from "../utils/AppError.js";
import { verificarToken } from "../utils/token.js";

// Exige o cabeçalho "Authorization: Bearer <token>" e guarda em
// req.usuarioId o id do usuário logado, para os controllers usarem
export default function autenticar(req, _res, next) {
  const [tipo, token] = (req.headers.authorization ?? "").split(" ");
  if (tipo !== "Bearer" || !token) {
    return next(new AppError("Token de autenticação não informado.", 401));
  }
  try {
    req.usuarioId = verificarToken(token).sub;
    next();
  } catch (erro) {
    const mensagem =
      erro.name === "TokenExpiredError"
        ? "Token expirado. Faça login novamente."
        : "Token inválido.";
    next(new AppError(mensagem, 401));
  }
}
