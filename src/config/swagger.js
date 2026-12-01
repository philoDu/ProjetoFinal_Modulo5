import { fileURLToPath } from "node:url";
import swaggerJsdoc from "swagger-jsdoc";
import { STATUS, PRIORIDADES, TIPOS } from "../constants/tarefa.js";

// Documentação da API no padrão OpenAPI 3, exibida pelo Swagger UI em /docs.
// O swagger-jsdoc junta esta base com os comentários @openapi das rotas.

// Caminho de um arquivo do projeto, com "/" (o glob não aceita "\" do Windows)
const caminho = (relativo) =>
  fileURLToPath(new URL(relativo, import.meta.url)).replace(/\\/g, "/");

const erro = (exemplo) => ({
  description: exemplo.descricao,
  content: {
    "application/json": {
      schema: { $ref: "#/components/schemas/Erro" },
      example: { erro: exemplo.mensagem },
    },
  },
});

const definicao = {
  openapi: "3.0.3",
  info: {
    title: "TaskFlow API",
    version: "1.0.0",
    description:
      "API do TaskFlow, gerenciador de tarefas inspirado no Jira " +
      "(projeto final do Módulo 5 do Senac). Para usar as rotas protegidas: " +
      "faça o cadastro ou o login em **/auth**, copie o `token` da resposta " +
      'e cole em **Authorize** (sem a palavra "Bearer"). ' +
      "As regras de negócio (RN01 a RN20) estão em docs/dominio.md.",
  },
  // URL relativa: a mesma documentação funciona no local e no Render
  servers: [{ url: "/", description: "Este servidor" }],
  tags: [
    { name: "Sistema", description: "Página inicial e diagnóstico" },
    { name: "Autenticação", description: "Cadastro e login (token JWT)" },
    { name: "Tarefas", description: "CRUD de tarefas" },
    { name: "Anexos", description: "Arquivos anexados às tarefas" },
    { name: "Usuários", description: "Consulta e edição de usuários" },
  ],
  // Por padrão, toda rota exige o token; as públicas declaram security: []
  security: [{ bearerAuth: [] }],
  components: {
    securitySchemes: {
      bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
    },
    parameters: {
      idTarefa: {
        name: "id",
        in: "path",
        required: true,
        description: "Id da tarefa (ObjectId do MongoDB)",
        schema: { type: "string", example: "6b02ff36042782cd8aa050ca" },
      },
      idUsuario: {
        name: "id",
        in: "path",
        required: true,
        description: "Id do usuário (ObjectId do MongoDB)",
        schema: { type: "string", example: "6b0db328bad8ebb0f5df5585" },
      },
      idAnexo: {
        name: "anexoId",
        in: "path",
        required: true,
        description: "Id do anexo",
        schema: { type: "string" },
      },
    },
    responses: {
      DadosInvalidos: erro({
        descricao: "Dados inválidos ou regra de negócio violada",
        mensagem: "O título deve ter no mínimo 3 caracteres.",
      }),
      NaoAutenticado: erro({
        descricao: "Token ausente, inválido ou expirado",
        mensagem: "Token de autenticação não informado.",
      }),
      TarefaNaoEncontrada: erro({
        descricao: "Tarefa inexistente ou id inválido",
        mensagem: "Tarefa não encontrada.",
      }),
      UsuarioNaoEncontrado: erro({
        descricao: "Usuário inexistente ou id inválido",
        mensagem: "Usuário não encontrado.",
      }),
    },
    schemas: {
      Erro: {
        type: "object",
        properties: {
          erro: { type: "string" },
          campos: {
            type: "object",
            description: "Só nos erros de validação do banco: { campo: mensagem }",
            additionalProperties: { type: "string" },
          },
        },
      },
      UsuarioResumo: {
        type: "object",
        properties: {
          id: { type: "string" },
          nome: { type: "string", example: "Felipe Duarte" },
          email: { type: "string", example: "felipe@email.com" },
        },
      },
      Usuario: {
        allOf: [
          { $ref: "#/components/schemas/UsuarioResumo" },
          {
            type: "object",
            properties: {
              criadoEm: { type: "string", format: "date-time" },
              atualizadoEm: { type: "string", format: "date-time" },
            },
          },
        ],
      },
      Sessao: {
        type: "object",
        properties: {
          token: { type: "string", description: "JWT; vale 1 hora" },
          usuario: { $ref: "#/components/schemas/UsuarioResumo" },
        },
      },
      Anexo: {
        type: "object",
        properties: {
          id: { type: "string" },
          nomeOriginal: { type: "string", example: "manual.pdf" },
          tipo: { type: "string", example: "application/pdf" },
          tamanho: { type: "integer", description: "Em bytes" },
          enviadoPor: { type: "string", description: "Id do usuário" },
          enviadoEm: { type: "string", format: "date-time" },
        },
      },
      TarefaEntrada: {
        type: "object",
        description:
          "Campos que o cliente pode enviar. id, codigo, criadoPor, anexos e " +
          "as datas do sistema são ignorados.",
        properties: {
          titulo: { type: "string", minLength: 3, maxLength: 120 },
          tipo: { type: "string", enum: TIPOS, default: "tarefa" },
          descricao: { type: "string" },
          status: { type: "string", enum: STATUS, default: "a-fazer" },
          prioridade: { type: "string", enum: PRIORIDADES, default: "media" },
          responsaveis: {
            type: "array",
            items: { type: "string" },
            description: "Ids de usuários existentes",
          },
          dataInicio: {
            type: "string",
            example: "2026-12-01",
            description: "AAAA-MM-DD; padrão: data de criação (RN03)",
          },
          dataEntrega: {
            type: "string",
            example: "2026-12-31",
            description: "AAAA-MM-DD; padrão: criação + 30 dias (RN03)",
          },
          pontos: {
            type: "number",
            nullable: true,
            example: 2.5,
            description: "≥ 0, até duas casas (RN12)",
          },
          vinculadas: {
            type: "array",
            items: { type: "string" },
            description: "Ids de tarefas existentes (RN10)",
          },
          solucao: {
            type: "string",
            description: "Obrigatória para concluir, com pontos e datas (RN14)",
          },
        },
      },
      Tarefa: {
        allOf: [
          { $ref: "#/components/schemas/TarefaEntrada" },
          {
            type: "object",
            properties: {
              id: { type: "string" },
              codigo: { type: "string", example: "TF-42" },
              criadoPor: { $ref: "#/components/schemas/UsuarioResumo" },
              responsaveis: {
                type: "array",
                items: { $ref: "#/components/schemas/UsuarioResumo" },
              },
              anexos: {
                type: "array",
                items: { $ref: "#/components/schemas/Anexo" },
              },
              concluidaEm: {
                type: "string",
                format: "date-time",
                nullable: true,
              },
              criadoEm: { type: "string", format: "date-time" },
              atualizadoEm: { type: "string", format: "date-time" },
            },
          },
        ],
      },
    },
  },
};

export const especificacao = swaggerJsdoc({
  definition: definicao,
  apis: [caminho("../routes/*.js"), caminho("../app.js")],
});
