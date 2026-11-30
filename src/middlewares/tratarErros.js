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

  if (erro.type === "entity.parse.failed") {
    return res
      .status(400)
      .json({ erro: "O corpo da requisição não é um JSON válido." });
  }

  console.error("[ERRO]", erro);
  res.status(500).json({ erro: "Erro interno do servidor." });
}
