import mongoose from "mongoose";
import { Tarefa } from "../models/Tarefa.js";
import { Contador } from "../models/Contador.js";

// populate: troca os ids de usuário pelos dados do usuário (só nome e email)
const USUARIOS = [
  { path: "criadoPor", select: "nome email" },
  { path: "responsaveis", select: "nome email" },
];

// Usuário preenchido pelo populate vira { id, nome, email }; um id solto
// (sem populate) vira texto. null/undefined (usuário ausente) passa direto.
function paraUsuario(valor) {
  if (valor == null) return valor;
  if (valor._id) {
    return { id: valor._id.toString(), nome: valor.nome, email: valor.email };
  }
  return valor.toString();
}

// Converte o documento do MongoDB para o formato usado pela aplicação
function paraObjeto(documento) {
  if (!documento) return null;
  const { _id, __v, ...campos } = documento;
  return {
    id: _id.toString(),
    ...campos,
    criadoPor: paraUsuario(campos.criadoPor),
    responsaveis: (campos.responsaveis ?? [])
      .filter((usuario) => usuario != null)
      .map(paraUsuario),
  };
}

async function proximoCodigo() {
  const contador = await Contador.findOneAndUpdate(
    { _id: "tarefas" },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: "after" },
  );
  return `TF-${contador.seq}`;
}

export const tarefasRepository = {
  async listar() {
    const documentos = await Tarefa.find()
      .sort({ criadoEm: -1 })
      .populate(USUARIOS)
      .lean();
    return documentos.map(paraObjeto);
  },

  // Tarefas criadas pelo usuário (usa o índice de criadoPor)
  async listarPorUsuario(usuarioId) {
    if (!mongoose.isValidObjectId(usuarioId)) return [];
    const documentos = await Tarefa.find({ criadoPor: usuarioId })
      .sort({ criadoEm: -1 })
      .populate(USUARIOS)
      .lean();
    return documentos.map(paraObjeto);
  },

  async buscarPorId(id) {
    if (!mongoose.isValidObjectId(id)) return null;
    return paraObjeto(await Tarefa.findById(id).populate(USUARIOS).lean());
  },

  async criar(dados) {
    const documento = await Tarefa.create({
      ...dados,
      codigo: await proximoCodigo(),
    });
    await documento.populate(USUARIOS);
    return paraObjeto(documento.toObject());
  },

  async atualizar(id, dados) {
    if (!mongoose.isValidObjectId(id)) return null;
    // Campos controlados pelo sistema não são regravados
    const { id: _id, codigo, criadoEm, atualizadoEm, ...campos } = dados;
    const documento = await Tarefa.findByIdAndUpdate(id, campos, {
      returnDocument: "after",
      runValidators: true,
    })
      .populate(USUARIOS)
      .lean();
    return paraObjeto(documento);
  },

  async excluir(id) {
    if (!mongoose.isValidObjectId(id)) return false;
    const documento = await Tarefa.findByIdAndDelete(id);
    return documento !== null;
  },

  // Dos ids informados, devolve os que pertencem a tarefas existentes
  async idsExistentes(ids) {
    const validos = ids.filter((id) => mongoose.isValidObjectId(id));
    const documentos = await Tarefa.find(
      { _id: { $in: validos } },
      { _id: 1 },
    ).lean();
    return documentos.map((documento) => documento._id.toString());
  },

  // true se o usuário criou alguma tarefa ou é responsável por alguma
  async existeComUsuario(usuarioId) {
    if (!mongoose.isValidObjectId(usuarioId)) return false;
    const tarefa = await Tarefa.exists({
      $or: [{ criadoPor: usuarioId }, { responsaveis: usuarioId }],
    });
    return tarefa !== null;
  },

  async removerDosVinculos(id) {
    await Tarefa.updateMany({ vinculadas: id }, { $pull: { vinculadas: id } });
  },
};
