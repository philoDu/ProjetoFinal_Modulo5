import { AppError } from "../utils/AppError.js";

export default function tratarErros(erro, _req, res, _next) {
  if (erro instanceof AppError) {
    return res.status(erro.status).json({ erro: erro.message });
  }

  if (erro.name === "ValidationError") {
    return res.status(400).json({
      erro: "Dados inválidos.",
      campos: Object.fromEntries(
        Object.entries(erro.errors).map(([campo, detalhe]) => [
          campo,
          detalhe.name === "CastError"
            ? `Valor inválido para '${campo}'.`
            : detalhe.message,
        ]),
      ),
    });
  }

  if (erro.name === "CastError") {
    return res.status(400).json({
      erro: "Dados inválidos.",
      campos: { [erro.path]: `Valor inválido para '${erro.path}'.` },
    });
  }

  if (erro.code === 11000) {
    const [campo] = Object.keys(erro.keyValue ?? {});
    return res.status(409).json({
      erro: "Valor já cadastrado.",
      campos: {
        [campo]: `Já existe um registro com este valor de '${campo}'.`,
      },
    });
  }

  // Erros do Multer (upload de anexos, RN19)
  if (erro.name === "MulterError") {
    const mensagens = {
      LIMIT_FILE_SIZE: "Cada arquivo pode ter no máximo 5 MB (RN19).",
      LIMIT_FILE_COUNT: "Envie no máximo 5 arquivos por vez.",
      LIMIT_UNEXPECTED_FILE:
        erro.field === "arquivos"
          ? "Envie no máximo 5 arquivos por vez."
          : `Campo de arquivo inesperado: '${erro.field}'. Use 'arquivo' ` +
            "(rota /anexo) ou 'arquivos' (rota /anexos).",
    };
    return res
      .status(400)
      .json({ erro: mensagens[erro.code] ?? "Envio de arquivo inválido." });
  }

  if (erro.type === "entity.parse.failed") {
    return res
      .status(400)
      .json({ erro: "O corpo da requisição não é um JSON válido." });
  }

  console.error("[ERRO]", erro);
  res.status(500).json({ erro: "Erro interno do servidor." });
}
