import multer from "multer";
import { AppError } from "../utils/AppError.js";
import {
  ANEXO_TAMANHO_MAX,
  ANEXOS_POR_ENVIO,
  ANEXO_TIPOS,
} from "../constants/anexo.js";

// Multer: lê o corpo multipart/form-data (formulário com arquivos).
// memoryStorage: cada arquivo chega ao service como um Buffer em req.file(s),
// e é o service que decide onde guardar (GridFS). Os limites ficam aqui
// (RN19) para o Multer parar a leitura de um arquivo grande demais.
const receber = multer({
  storage: multer.memoryStorage(),
  // Os navegadores mandam o nome do arquivo em UTF-8; o padrão do Multer
  // (latin1) transformaria "Anotações.txt" em "AnotaÃ§Ãµes.txt"
  defParamCharset: "utf8",
  limits: { fileSize: ANEXO_TAMANHO_MAX, files: ANEXOS_POR_ENVIO },
  fileFilter(_req, arquivo, aceitar) {
    if (ANEXO_TIPOS.includes(arquivo.mimetype)) return aceitar(null, true);
    aceitar(
      new AppError(
        `Tipo de arquivo não permitido: ${arquivo.originalname}. ` +
          "Use imagem (PNG, JPEG, GIF ou WEBP), PDF ou texto (RN19).",
      ),
    );
  },
});

// Um arquivo, no campo "arquivo"
export const receberAnexo = receber.single("arquivo");

// Vários arquivos, no campo "arquivos"
export const receberAnexos = receber.array("arquivos", ANEXOS_POR_ENVIO);
