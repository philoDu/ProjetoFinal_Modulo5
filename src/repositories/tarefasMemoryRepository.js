import { randomUUID } from "node:crypto";

// O "banco de dados" em memória: some quando o servidor reinicia
const tarefas = [];
let ultimoCodigo = 0;

// Devolve uma cópia, para ninguém alterar os dados guardados por fora
function copiar(tarefa) {
  return structuredClone(tarefa);
}

// Como no repository do MongoDB: o arquivoId não sai na resposta
function semArquivoId(tarefa) {
  return {
    ...tarefa,
    anexos: (tarefa.anexos ?? []).map(({ arquivoId, ...anexo }) => anexo),
  };
}

export const tarefasRepository = {
  async listar() {
    return tarefas.map(copiar);
  },

  async listarPorUsuario(usuarioId) {
    return tarefas.filter((t) => t.criadoPor === usuarioId).map(copiar);
  },

  async buscarPorId(id) {
    const tarefa = tarefas.find((t) => t.id === id);
    return tarefa ? copiar(tarefa) : null;
  },

  async criar(dados) {
    ultimoCodigo++;
    const agora = new Date().toISOString();
    const tarefa = {
      ...dados,
      id: randomUUID(),
      codigo: `TF-${ultimoCodigo}`,
      criadoEm: agora,
      atualizadoEm: agora,
    };
    tarefas.push(tarefa);
    return copiar(tarefa);
  },

  async atualizar(id, dados) {
    const indice = tarefas.findIndex((t) => t.id === id);
    if (indice === -1) return null;
    tarefas[indice] = {
      ...tarefas[indice],
      ...dados,
      id,
      atualizadoEm: new Date().toISOString(),
    };
    return copiar(tarefas[indice]);
  },

  async excluir(id) {
    const indice = tarefas.findIndex((t) => t.id === id);
    if (indice === -1) return false;
    tarefas.splice(indice, 1);
    return true;
  },

  async idsExistentes(ids) {
    return ids.filter((id) => tarefas.some((t) => t.id === id));
  },

  async existeComUsuario(usuarioId) {
    return tarefas.some(
      (t) =>
        t.criadoPor === usuarioId || (t.responsaveis ?? []).includes(usuarioId),
    );
  },

  async adicionarAnexos(id, anexos) {
    const tarefa = tarefas.find((t) => t.id === id);
    if (!tarefa) return null;
    const novos = anexos.map((anexo) => ({
      ...anexo,
      id: randomUUID(),
      enviadoEm: new Date().toISOString(),
    }));
    tarefa.anexos = [...(tarefa.anexos ?? []), ...novos];
    return copiar(semArquivoId(tarefa));
  },

  async buscarAnexo(tarefaId, anexoId) {
    const tarefa = tarefas.find((t) => t.id === tarefaId);
    const anexo = (tarefa?.anexos ?? []).find((a) => a.id === anexoId);
    return anexo ? copiar(anexo) : null;
  },

  async removerAnexo(tarefaId, anexoId) {
    const tarefa = tarefas.find((t) => t.id === tarefaId);
    if (!tarefa?.anexos?.some((a) => a.id === anexoId)) return null;
    tarefa.anexos = tarefa.anexos.filter((a) => a.id !== anexoId);
    return copiar(semArquivoId(tarefa));
  },

  async arquivosDaTarefa(id) {
    const tarefa = tarefas.find((t) => t.id === id);
    return (tarefa?.anexos ?? []).map((a) => a.arquivoId);
  },

  async removerDosVinculos(id) {
    for (const tarefa of tarefas) {
      tarefa.vinculadas = (tarefa.vinculadas ?? []).filter((v) => v !== id);
    }
  },
};
