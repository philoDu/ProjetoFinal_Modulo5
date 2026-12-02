// Dados de demonstração: cria usuários e tarefas para o app parecer "em uso".
// Uso: npm run popular (grava no banco do MONGODB_URI, local ou Atlas).
// Todos os usuários entram com a senha 123456.
//
// Os dados passam pelos services, como numa requisição: valem todas as regras
// (código TF-n, RN03, RN14, RN18...). Nada é apagado: se algum usuário de
// demonstração já existir, o script para sem gravar nada.

// O SMTP é desligado ANTES de carregar o resto (por isso os imports são
// dinâmicos, abaixo): popular o banco não pode mandar dezenas de e-mails.
// O dotenv não sobrescreve uma variável que já existe.
process.env.SMTP_HOST = "";

const { default: bcrypt } = await import("bcryptjs");
const { default: mongoose } = await import("mongoose");
const { env } = await import("../config/env.js");
const { conectarBanco } = await import("../config/database.js");
const usuariosService = await import("../services/usuariosService.js");
const tarefasService = await import("../services/tarefasService.js");
const { aguardarEnvios } = await import("../services/emailService.js");

const SENHA = "123456";

const USUARIOS = [
  { chave: "ana", nome: "Ana Souza" },
  { chave: "bruno", nome: "Bruno Lima" },
  { chave: "carla", nome: "Carla Mendes" },
  { chave: "diego", nome: "Diego Alves" },
  { chave: "elisa", nome: "Elisa Rocha" },
  { chave: "fabio", nome: "Fábio Nunes" },
];

// Data AAAA-MM-DD relativa a hoje, no horário de Brasília
function dia(deslocamento) {
  const hoje = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
  }).format(new Date());
  const [ano, mes, d] = hoje.split("-").map(Number);
  return new Date(Date.UTC(ano, mes - 1, d + deslocamento))
    .toISOString()
    .slice(0, 10);
}

// criador e responsaveis usam as chaves de USUARIOS; vinculadas, as chaves
// de tarefas criadas antes nesta lista
const TAREFAS = [
  {
    chave: "login",
    criador: "ana",
    tipo: "tarefa",
    titulo: "Criar tela de login do portal do cliente",
    descricao: "Formulário com e-mail e senha, validação e mensagens de erro.",
    status: "concluida",
    prioridade: "alta",
    responsaveis: ["bruno"],
    dataInicio: dia(-40),
    dataEntrega: dia(-25),
    pontos: 5,
    solucao: "Tela entregue com validação por campo e testes no navegador.",
  },
  {
    chave: "senhaReset",
    criador: "ana",
    tipo: "bug",
    titulo: "Link de redefinição de senha expira cedo demais",
    descricao: "Usuários relatam que o link expira em poucos minutos.",
    status: "concluida",
    prioridade: "critica",
    responsaveis: ["bruno", "carla"],
    dataInicio: dia(-20),
    dataEntrega: dia(-18),
    pontos: 2,
    solucao: "Prazo do token corrigido de 5 minutos para 1 hora.",
    vinculadas: ["login"],
  },
  {
    chave: "impressora",
    criador: "diego",
    tipo: "chamado",
    titulo: "Impressora do financeiro não imprime em rede",
    descricao: "A impressora aparece offline para todos do setor.",
    status: "concluida",
    prioridade: "media",
    responsaveis: ["elisa"],
    dataInicio: dia(-12),
    dataEntrega: dia(-10),
    pontos: 1,
    solucao: "IP fixo configurado na impressora e fila recriada nos PCs.",
  },
  {
    chave: "vpn",
    criador: "fabio",
    tipo: "chamado",
    titulo: "Acesso à VPN para novo colaborador",
    status: "concluida",
    prioridade: "baixa",
    // sem responsável: a RN18 atribui quem concluiu (o próprio criador)
    responsaveis: [],
    dataInicio: dia(-6),
    dataEntrega: dia(-5),
    pontos: 0.5,
    solucao: "Usuário criado na VPN e instruções enviadas por e-mail.",
  },
  {
    chave: "dashboard",
    criador: "ana",
    tipo: "tarefa",
    titulo: "Painel de indicadores de atendimento",
    descricao: "Gráficos de chamados abertos, fechados e tempo médio.",
    status: "em-revisao",
    prioridade: "alta",
    responsaveis: ["carla"],
    dataInicio: dia(-15),
    dataEntrega: dia(2),
    pontos: 8,
  },
  {
    chave: "exportar",
    criador: "bruno",
    tipo: "bug",
    titulo: "Exportação para CSV corta acentos",
    descricao: "Nomes como 'João' viram 'JoÃ£o' na planilha.",
    status: "em-revisao",
    prioridade: "media",
    responsaveis: ["bruno"],
    dataInicio: dia(-4),
    dataEntrega: dia(1),
    pontos: 1.5,
    solucao: "Arquivo gerado em UTF-8 com BOM; aguardando revisão.",
    vinculadas: ["dashboard"],
  },
  {
    chave: "api",
    criador: "carla",
    tipo: "tarefa",
    titulo: "Integrar o portal com a API de pagamentos",
    descricao: "Usar o ambiente de testes do provedor antes de publicar.",
    status: "em-andamento",
    prioridade: "critica",
    responsaveis: ["carla", "bruno"],
    dataInicio: dia(-10),
    dataEntrega: dia(10),
    pontos: 13,
  },
  {
    chave: "lentidao",
    criador: "elisa",
    tipo: "chamado",
    titulo: "Sistema de vendas lento no período da tarde",
    status: "em-andamento",
    prioridade: "alta",
    responsaveis: ["diego"],
    dataInicio: dia(-8),
    // entrega já passou: o front mostra a tarefa como atrasada (RN06)
    dataEntrega: dia(-2),
    pontos: 3,
  },
  {
    chave: "notificacoes",
    criador: "ana",
    tipo: "tarefa",
    titulo: "Notificações por e-mail para novos chamados",
    status: "em-andamento",
    prioridade: "media",
    responsaveis: ["fabio"],
    dataInicio: dia(-3),
    dataEntrega: dia(12),
    vinculadas: ["dashboard"],
  },
  {
    chave: "backup",
    criador: "diego",
    tipo: "tarefa",
    titulo: "Rotina de backup semanal do servidor de arquivos",
    status: "a-fazer",
    prioridade: "alta",
    responsaveis: ["diego", "elisa"],
    dataInicio: dia(0),
    dataEntrega: dia(14),
    pontos: 5,
  },
  {
    chave: "monitor",
    criador: "fabio",
    tipo: "chamado",
    titulo: "Monitor piscando na recepção",
    status: "a-fazer",
    prioridade: "baixa",
    responsaveis: [],
    dataInicio: dia(-1),
    dataEntrega: dia(6),
  },
  {
    chave: "filtro",
    criador: "carla",
    tipo: "bug",
    titulo: "Filtro por data ignora o último dia do intervalo",
    status: "a-fazer",
    prioridade: "media",
    responsaveis: ["bruno"],
    dataInicio: dia(-9),
    // atrasada sem ter começado
    dataEntrega: dia(-1),
    vinculadas: ["dashboard"],
  },
  {
    chave: "manual",
    criador: "elisa",
    tipo: "tarefa",
    titulo: "Manual de uso do portal para os clientes",
    descricao: "Passo a passo com imagens das principais telas.",
    status: "a-fazer",
    prioridade: "baixa",
    responsaveis: ["elisa"],
    // sem datas: valem os padrões da RN03 (hoje e hoje + 30)
  },
  {
    chave: "email",
    criador: "bruno",
    tipo: "chamado",
    titulo: "Caixa de e-mail cheia na diretoria",
    status: "a-fazer",
    prioridade: "critica",
    responsaveis: ["fabio"],
    dataInicio: dia(0),
    dataEntrega: dia(1),
  },
];

// Endereço e nome do banco, sem usuário nem senha, para conferir o destino
function hostDe(uri) {
  try {
    const { host, pathname } = new URL(uri);
    return `${host}${pathname}`;
  } catch {
    return "(endereço não identificado)";
  }
}

async function popular() {
  console.log(`[DEMO] Banco: ${hostDe(env.mongodbUri)}`);
  await conectarBanco({ tentativas: 3 });

  const emails = USUARIOS.map((u) => `${u.chave}@email.com`);
  const existentes = (await usuariosService.listar()).filter((u) =>
    emails.includes(u.email),
  );
  if (existentes.length > 0) {
    console.log(
      "[DEMO] Os dados de demonstração já existem " +
        `(${existentes.map((u) => u.email).join(", ")}). Nada foi gravado.`,
    );
    return;
  }

  const ids = {};
  for (const usuario of USUARIOS) {
    const hash = await bcrypt.hash(SENHA, 10);
    const criado = await usuariosService.criar(
      { nome: usuario.nome, email: `${usuario.chave}@email.com` },
      hash,
    );
    ids[usuario.chave] = criado.id;
  }
  console.log(`[DEMO] ${USUARIOS.length} usuários criados (senha ${SENHA})`);

  const tarefas = {};
  for (const {
    chave,
    criador,
    responsaveis,
    vinculadas,
    ...dados
  } of TAREFAS) {
    const criada = await tarefasService.criar(
      {
        ...dados,
        responsaveis: (responsaveis ?? []).map((c) => ids[c]),
        vinculadas: (vinculadas ?? []).map((c) => tarefas[c].id),
      },
      ids[criador],
    );
    tarefas[chave] = criada;
    console.log(`[DEMO] ${criada.codigo} (${criada.status}) ${criada.titulo}`);
  }
  console.log(`[DEMO] ${TAREFAS.length} tarefas criadas`);
}

try {
  await popular();
  process.exitCode = 0;
} catch (erro) {
  console.error("[DEMO] Falhou:", erro.message);
  process.exitCode = 1;
} finally {
  await aguardarEnvios();
  await mongoose.disconnect();
}
