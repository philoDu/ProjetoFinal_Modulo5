import { tarefasRepository } from "../repositories/tarefasMongoRepository.js";
import { usuariosRepository } from "../repositories/usuariosMongoRepository.js";
import { arquivosRepository } from "../repositories/arquivosGridfsRepository.js";
import { AppError } from "../utils/AppError.js";
import {
  TIPOS,
  STATUS,
  PRIORIDADES,
  FORMATO_DATA,
  TITULO_MIN,
  TITULO_MAX,
} from "../constants/tarefa.js";
import { ANEXOS_POR_TAREFA } from "../constants/anexo.js";
import { avisarResponsavel } from "./emailService.js";

// Campos que o cliente pode enviar; o resto (id, codigo, datas do sistema) é ignorado
const CAMPOS_EDITAVEIS = [
  "tipo",
  "titulo",
  "descricao",
  "projeto",
  "status",
  "prioridade",
  "responsaveis",
  "dataInicio",
  "dataEntrega",
  "pontos",
  "vinculadas",
  "solucao",
];

function filtrarCampos(dados) {
  const campos = Object.fromEntries(
    Object.entries(dados ?? {}).filter(([campo]) =>
      CAMPOS_EDITAVEIS.includes(campo),
    ),
  );
  // Formulários mandam "" quando a data fica em branco: conta como não
  // informada (vale o padrão na criação e no PUT, e a data atual no PATCH)
  if (campos.dataInicio === "") delete campos.dataInicio;
  if (campos.dataEntrega === "") delete campos.dataEntrega;
  return campos;
}

// O container roda em UTC; as datas do domínio seguem o horário de Brasília
const FUSO_HORARIO = "America/Sao_Paulo";

// Data (AAAA-MM-DD) no fuso da aplicação, somando alguns dias a um instante
function dataMaisDias(dias, base = new Date()) {
  const hoje = new Intl.DateTimeFormat("en-CA", {
    timeZone: FUSO_HORARIO,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(base);
  const [ano, mes, dia] = hoje.split("-").map(Number);
  return new Date(Date.UTC(ano, mes - 1, dia + dias))
    .toISOString()
    .slice(0, 10);
}

// RN01 e RN03: valores padrão dos campos editáveis (datas a partir da criação)
function valoresPadrao(criadoEm) {
  return {
    tipo: "tarefa",
    descricao: "",
    projeto: null, // (futuro) obrigatório quando existirem projetos
    status: "a-fazer",
    prioridade: "media",
    responsaveis: [],
    dataInicio: dataMaisDias(0, criadoEm),
    dataEntrega: dataMaisDias(30, criadoEm),
    pontos: null,
    vinculadas: [],
    solucao: "",
  };
}

function dataValida(texto) {
  if (!FORMATO_DATA.test(texto)) return false;
  const [ano, mes, dia] = texto.split("-").map(Number);
  const data = new Date(Date.UTC(ano, mes - 1, dia));
  return (
    data.getUTCFullYear() === ano &&
    data.getUTCMonth() === mes - 1 &&
    data.getUTCDate() === dia
  );
}

function temAteDuasCasas(numero) {
  const centesimos = numero * 100;
  return Math.abs(centesimos - Math.round(centesimos)) < 1e-9;
}

// RN13: pontos guardados em centésimos, convertidos na entrada e na saída
function paraArmazenamento(tarefa) {
  return {
    ...tarefa,
    pontos: tarefa.pontos == null ? null : Math.round(tarefa.pontos * 100),
  };
}

function paraSaida(tarefa) {
  return {
    ...tarefa,
    pontos: tarefa.pontos == null ? null : tarefa.pontos / 100,
  };
}

function normalizar(tarefa) {
  if (typeof tarefa.titulo === "string") {
    tarefa.titulo = tarefa.titulo.trim();
  }
  if (Array.isArray(tarefa.vinculadas)) {
    tarefa.vinculadas = [...new Set(tarefa.vinculadas)];
  }
  if (Array.isArray(tarefa.responsaveis)) {
    tarefa.responsaveis = [...new Set(tarefa.responsaveis)];
  }
  return tarefa;
}

function validar(tarefa) {
  if (!TIPOS.includes(tarefa.tipo)) {
    throw new AppError(`Tipo inválido. Use: ${TIPOS.join(", ")}.`);
  }
  if (!STATUS.includes(tarefa.status)) {
    throw new AppError(`Status inválido. Use: ${STATUS.join(", ")}.`);
  }
  if (!PRIORIDADES.includes(tarefa.prioridade)) {
    throw new AppError(`Prioridade inválida. Use: ${PRIORIDADES.join(", ")}.`);
  }
  if (typeof tarefa.titulo !== "string" || !tarefa.titulo.trim()) {
    throw new AppError("O título é obrigatório.");
  }
  if (tarefa.titulo.length > TITULO_MAX) {
    throw new AppError(`O título deve ter no máximo ${TITULO_MAX} caracteres.`);
  }
  if (tarefa.titulo.length < TITULO_MIN) {
    throw new AppError(`O título deve ter no mínimo ${TITULO_MIN} caracteres.`);
  }
  if (!tarefa.dataEntrega) {
    throw new AppError("A data de entrega é obrigatória.");
  }
  for (const campo of ["dataInicio", "dataEntrega"]) {
    if (tarefa[campo] && !dataValida(tarefa[campo])) {
      throw new AppError(
        `O campo '${campo}' deve ser uma data válida no formato AAAA-MM-DD.`,
      );
    }
  }
  // RN05
  if (tarefa.dataInicio && tarefa.dataEntrega < tarefa.dataInicio) {
    throw new AppError(
      "A data de entrega não pode ser anterior à data de início.",
    );
  }
  // RN12
  if (tarefa.pontos != null) {
    if (
      typeof tarefa.pontos !== "number" ||
      tarefa.pontos < 0 ||
      !temAteDuasCasas(tarefa.pontos)
    ) {
      throw new AppError(
        "Os pontos devem ser um número não negativo, com até duas casas decimais.",
      );
    }
  }
  for (const campo of ["responsaveis", "vinculadas"]) {
    if (!Array.isArray(tarefa[campo])) {
      throw new AppError(`O campo '${campo}' deve ser uma lista.`);
    }
  }
  if (tarefa.vinculadas.some((id) => typeof id !== "string")) {
    throw new AppError(
      "O campo 'vinculadas' deve conter apenas ids de tarefas.",
    );
  }
  // RN02
  if (typeof tarefa.criadoPor !== "string" || tarefa.criadoPor === "") {
    throw new AppError("O criador da tarefa (criadoPor) é obrigatório.");
  }
  if (tarefa.responsaveis.some((id) => typeof id !== "string")) {
    throw new AppError(
      "O campo 'responsaveis' deve conter apenas ids de usuários.",
    );
  }
  // RN10
  if (tarefa.id && tarefa.vinculadas.includes(tarefa.id)) {
    throw new AppError("Uma tarefa não pode ser vinculada a si mesma.");
  }
  // RN14: para concluir, todos estes campos precisam estar preenchidos
  if (tarefa.status === "concluida") {
    const faltando = [];
    if (typeof tarefa.solucao !== "string" || tarefa.solucao.trim() === "") {
      faltando.push("solução");
    }
    if (tarefa.pontos == null) faltando.push("pontos");
    if (!tarefa.dataInicio) faltando.push("data de início");
    if (!tarefa.dataEntrega) faltando.push("data de entrega");
    if (faltando.length > 0) {
      throw new AppError(
        `Para concluir a tarefa, preencha: ${faltando.join(", ")}.`,
      );
    }
  }
}

// Avisa por e-mail quem passou a ser responsável pela tarefa, menos quem fez
// a alteração (não precisa ser avisado do que acabou de fazer).
// tarefa: como o repository devolve (responsáveis com nome e e-mail)
function avisarNovosResponsaveis(tarefa, idsAnteriores, usuarioId) {
  for (const responsavel of tarefa.responsaveis) {
    const novo = !idsAnteriores.includes(responsavel.id);
    if (novo && responsavel.id !== usuarioId) {
      avisarResponsavel(responsavel, tarefa);
    }
  }
}

// RN18: concluída sem responsável? Quem concluiu vira o responsável
function atribuirQuemConclui(tarefa, usuarioId) {
  if (tarefa.status === "concluida" && tarefa.responsaveis.length === 0) {
    tarefa.responsaveis = [usuarioId];
  }
}

// RN15
function aplicarConclusao(nova, anterior) {
  if (nova.status === "concluida" && anterior?.status !== "concluida") {
    nova.concluidaEm = new Date().toISOString();
  }
  if (nova.status !== "concluida") {
    nova.concluidaEm = null;
  }
}

export async function listar() {
  const tarefas = await tarefasRepository.listar();
  return tarefas.map(paraSaida);
}

// Tarefas criadas por um usuário (404 se o usuário não existir)
export async function listarPorUsuario(usuarioId) {
  const usuario = await usuariosRepository.buscarPorId(usuarioId);
  if (!usuario) throw new AppError("Usuário não encontrado.", 404);
  const tarefas = await tarefasRepository.listarPorUsuario(usuarioId);
  return tarefas.map(paraSaida);
}

export async function buscarPorId(id) {
  const tarefa = await tarefasRepository.buscarPorId(id);
  if (!tarefa) throw new AppError("Tarefa não encontrada.", 404);
  return paraSaida(tarefa);
}

// Todos os ids de 'vinculadas' precisam ser de tarefas existentes
async function validarVinculadas(vinculadas) {
  if (vinculadas.length === 0) return;
  const existentes = await tarefasRepository.idsExistentes(vinculadas);
  const inexistentes = vinculadas.filter((id) => !existentes.includes(id));
  if (inexistentes.length > 0) {
    throw new AppError(
      `Tarefas vinculadas não encontradas: ${inexistentes.join(", ")}.`,
    );
  }
}

// O criador e os responsáveis precisam ser usuários existentes
async function validarUsuarios(tarefa) {
  const ids = [...new Set([tarefa.criadoPor, ...tarefa.responsaveis])];
  const existentes = await usuariosRepository.idsExistentes(ids);
  const inexistentes = ids.filter((id) => !existentes.includes(id));
  if (inexistentes.length > 0) {
    throw new AppError(
      `Usuários não encontrados: ${inexistentes.join(", ")}.`,
    );
  }
}

export async function criar(dados, usuarioId) {
  // O que o cliente enviar substitui os valores padrão.
  // RN02: o criador é o usuário autenticado, nunca um valor do corpo
  const tarefa = {
    ...valoresPadrao(),
    ...filtrarCampos(dados),
    criadoPor: usuarioId,
  };
  normalizar(tarefa);
  validar(tarefa);
  atribuirQuemConclui(tarefa, usuarioId);
  await validarVinculadas(tarefa.vinculadas);
  await validarUsuarios(tarefa);
  aplicarConclusao(tarefa, null);
  const criada = await tarefasRepository.criar(paraArmazenamento(tarefa));
  avisarNovosResponsaveis(criada, [], usuarioId);
  return paraSaida(criada);
}

// Grava a nova versão da tarefa, partindo da versão atual guardada no banco.
// usuarioId: quem está alterando (do token), usado na RN18
async function salvar(id, anterior, nova, usuarioId) {
  // RN02: o criador não muda depois da criação
  nova.criadoPor = anterior.criadoPor;
  normalizar(nova);
  validar(nova);
  atribuirQuemConclui(nova, usuarioId);
  await validarVinculadas(nova.vinculadas);
  await validarUsuarios(nova);
  aplicarConclusao(nova, anterior);

  const salva = await tarefasRepository.atualizar(id, paraArmazenamento(nova));
  // A tarefa pode ter sido excluída entre a busca e a gravação
  if (!salva) throw new AppError("Tarefa não encontrada.", 404);
  avisarNovosResponsaveis(salva, anterior.responsaveis, usuarioId);
  return paraSaida(salva);
}

// O repository devolve usuários como { id, nome, email };
// as regras usam só o id
function idDe(usuario) {
  return usuario && typeof usuario === "object" ? usuario.id : usuario;
}

async function buscarAtual(id) {
  const atual = await tarefasRepository.buscarPorId(id);
  if (!atual) throw new AppError("Tarefa não encontrada.", 404);
  return {
    ...paraSaida(atual),
    criadoPor: idDe(atual.criadoPor),
    responsaveis: atual.responsaveis.map(idDe),
  };
}

// PATCH: altera só os campos enviados
export async function atualizar(id, dados, usuarioId) {
  const anterior = await buscarAtual(id);
  const nova = { ...anterior, ...filtrarCampos(dados) };
  return salvar(id, anterior, nova, usuarioId);
}

// PUT: substitui a tarefa; os campos não enviados voltam ao valor padrão
export async function substituir(id, dados, usuarioId) {
  const anterior = await buscarAtual(id);
  const nova = {
    ...anterior,
    ...valoresPadrao(anterior.criadoEm),
    ...filtrarCampos(dados),
  };
  return salvar(id, anterior, nova, usuarioId);
}

export async function excluir(id) {
  const arquivos = await tarefasRepository.arquivosDaTarefa(id);
  const excluiu = await tarefasRepository.excluir(id);
  if (!excluiu) throw new AppError("Tarefa não encontrada.", 404);
  await tarefasRepository.removerDosVinculos(id); // RN11
  await excluirArquivos(arquivos); // RN20
}

// --- Anexos (RN19 e RN20) ---

// Apaga arquivos do armazenamento sem interromper quem chamou: um arquivo
// que sobrar não afeta o uso do app, só ocupa espaço (fica no log)
async function excluirArquivos(ids) {
  for (const id of ids) {
    try {
      await arquivosRepository.excluir(id);
    } catch (erro) {
      console.error("[ANEXOS] Falha ao apagar o arquivo", id, erro.message);
    }
  }
}

// arquivos: os que o Multer recebeu (já conferidos quanto a tipo e tamanho)
export async function adicionarAnexos(tarefaId, arquivos, usuarioId) {
  if (!arquivos || arquivos.length === 0) {
    throw new AppError("Envie ao menos um arquivo.");
  }
  const tarefa = await tarefasRepository.buscarPorId(tarefaId);
  if (!tarefa) throw new AppError("Tarefa não encontrada.", 404);
  const total = tarefa.anexos.length + arquivos.length;
  if (total > ANEXOS_POR_TAREFA) {
    throw new AppError(
      `Uma tarefa aceita no máximo ${ANEXOS_POR_TAREFA} anexos (RN19); ` +
        `esta já tem ${tarefa.anexos.length}.`,
    );
  }

  // Grava os arquivos; se algo falhar no meio, apaga os que já foram
  const anexos = [];
  try {
    for (const arquivo of arquivos) {
      const arquivoId = await arquivosRepository.salvar({
        buffer: arquivo.buffer,
        nome: arquivo.originalname,
        tipo: arquivo.mimetype,
      });
      anexos.push({
        arquivoId,
        nomeOriginal: arquivo.originalname,
        tipo: arquivo.mimetype,
        tamanho: arquivo.size,
        enviadoPor: usuarioId,
      });
    }
    const atualizada = await tarefasRepository.adicionarAnexos(
      tarefaId,
      anexos,
    );
    // A tarefa pode ter sido excluída enquanto os arquivos eram gravados
    if (!atualizada) throw new AppError("Tarefa não encontrada.", 404);
    return paraSaida(atualizada);
  } catch (erro) {
    await excluirArquivos(anexos.map((anexo) => anexo.arquivoId));
    throw erro;
  }
}

// Dados do anexo e o stream com o conteúdo, para o download
export async function abrirAnexo(tarefaId, anexoId) {
  const anexo = await tarefasRepository.buscarAnexo(tarefaId, anexoId);
  if (!anexo) throw new AppError("Anexo não encontrado.", 404);
  return { anexo, conteudo: arquivosRepository.abrirLeitura(anexo.arquivoId) };
}

export async function removerAnexo(tarefaId, anexoId) {
  const anexo = await tarefasRepository.buscarAnexo(tarefaId, anexoId);
  if (!anexo) throw new AppError("Anexo não encontrado.", 404);
  const atualizada = await tarefasRepository.removerAnexo(tarefaId, anexoId);
  if (!atualizada) throw new AppError("Anexo não encontrado.", 404);
  await excluirArquivos([anexo.arquivoId]);
  return paraSaida(atualizada);
}
