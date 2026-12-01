import mongoose from "mongoose";
import { Usuario } from "../models/Usuario.js";

// Converte o documento do MongoDB para o formato usado pela aplicação.
// A senha (hash) é sempre retirada: o create devolve o documento inteiro
function paraObjeto(documento) {
  if (!documento) return null;
  const { _id, __v, senha, ...campos } = documento;
  return { id: _id.toString(), ...campos };
}

export const usuariosRepository = {
  async listar() {
    const documentos = await Usuario.find().sort({ nome: 1 }).lean();
    return documentos.map(paraObjeto);
  },

  async buscarPorId(id) {
    if (!mongoose.isValidObjectId(id)) return null;
    return paraObjeto(await Usuario.findById(id).lean());
  },

  async buscarPorEmail(email) {
    return paraObjeto(await Usuario.findOne({ email }).lean());
  },

  // Só para o login: devolve o usuário junto com o hash da senha
  async buscarComSenha(email) {
    const documento = await Usuario.findOne({ email }).select("+senha").lean();
    if (!documento) return null;
    return { ...paraObjeto(documento), senha: documento.senha };
  },

  async criar(dados) {
    const documento = await Usuario.create(dados);
    return paraObjeto(documento.toObject());
  },

  async atualizar(id, dados) {
    if (!mongoose.isValidObjectId(id)) return null;
    const { id: _id, criadoEm, atualizadoEm, ...campos } = dados;
    const documento = await Usuario.findByIdAndUpdate(id, campos, {
      returnDocument: "after",
      runValidators: true,
    }).lean();
    return paraObjeto(documento);
  },

  async excluir(id) {
    if (!mongoose.isValidObjectId(id)) return false;
    const documento = await Usuario.findByIdAndDelete(id);
    return documento !== null;
  },

  // Dos ids informados, devolve os que pertencem a usuários existentes
  async idsExistentes(ids) {
    const validos = ids.filter((id) => mongoose.isValidObjectId(id));
    const documentos = await Usuario.find(
      { _id: { $in: validos } },
      { _id: 1 },
    ).lean();
    return documentos.map((documento) => documento._id.toString());
  },
};
