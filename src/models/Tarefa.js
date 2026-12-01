import mongoose from "mongoose";
import {
  TIPOS,
  STATUS,
  PRIORIDADES,
  TITULO_MIN,
  TITULO_MAX,
  FORMATO_DATA,
} from "../constants/tarefa.js";

const tarefaSchema = new mongoose.Schema(
  {
    codigo: { type: String, required: true, unique: true },
    tipo: {
      type: String,
      enum: { values: TIPOS, message: "Tipo inválido: {VALUE}." },
      default: "tarefa",
    },
    titulo: {
      type: String,
      required: [true, "O título é obrigatório."],
      trim: true,
      minlength: [
        TITULO_MIN,
        `O título deve ter no mínimo ${TITULO_MIN} caracteres.`,
      ],
      maxlength: [
        TITULO_MAX,
        `O título deve ter no máximo ${TITULO_MAX} caracteres.`,
      ],
    },
    descricao: { type: String, default: "" },
    projeto: { type: String, default: null },
    status: {
      type: String,
      enum: { values: STATUS, message: "Status inválido: {VALUE}." },
      default: "a-fazer",
    },
    prioridade: {
      type: String,
      enum: { values: PRIORIDADES, message: "Prioridade inválida: {VALUE}." },
      default: "media",
    },
    // RN02: quem criou a tarefa (relação 1-para-muitos com Usuario)
    criadoPor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Usuario",
      required: [true, "O criador da tarefa (criadoPor) é obrigatório."],
      index: true,
    },
    // Relação muitos-para-muitos com Usuario
    responsaveis: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: "Usuario" }],
      default: [],
    },
    dataInicio: {
      type: String,
      match: [
        FORMATO_DATA,
        "Data em formato inválido, use o formato AAAA-MM-DD.",
      ],
      default: null,
    },
    dataEntrega: {
      type: String,
      match: [
        FORMATO_DATA,
        "Data em formato inválido, use o formato AAAA-MM-DD.",
      ],
      required: [true, "A data de entrega é obrigatória."],
    },
    pontos: {
      type: Number,
      default: null,
      min: [0, "Os pontos não podem ser negativos."],
      validate: {
        validator: (valor) => valor == null || Number.isInteger(valor),
        message: "Os pontos devem ser armazenados em centésimos (inteiro).",
      },
    },
    vinculadas: { type: [String], default: [] },
    solucao: { type: String, default: "" },
    concluidaEm: { type: Date, default: null },
  },
  {
    timestamps: { createdAt: "criadoEm", updatedAt: "atualizadoEm" },
  },
);

export const Tarefa = mongoose.model("Tarefa", tarefaSchema);
