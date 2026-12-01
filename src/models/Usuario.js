import mongoose from "mongoose";
import { FORMATO_EMAIL } from "../constants/usuario.js";

const usuarioSchema = new mongoose.Schema(
  {
    nome: {
      type: String,
      required: [true, "O nome é obrigatório."],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "O e-mail é obrigatório."],
      lowercase: true,
      trim: true,
      unique: true,
      match: [FORMATO_EMAIL, "E-mail inválido."],
    },
    // Guarda só o hash do bcrypt, nunca a senha em texto.
    // select: false: as consultas não trazem a senha, a não ser que peçam
    // explicitamente com .select("+senha") (só o login faz isso)
    senha: {
      type: String,
      required: [true, "A senha é obrigatória."],
      select: false,
    },
  },
  {
    timestamps: { createdAt: "criadoEm", updatedAt: "atualizadoEm" },
  },
);

export const Usuario = mongoose.model("Usuario", usuarioSchema);
