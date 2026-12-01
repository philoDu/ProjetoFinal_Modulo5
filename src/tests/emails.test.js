import {
  api,
  conectar,
  limpar,
  desconectar,
  criarSessao,
} from "./ajudantes.js";
import { emailsSemSmtp, aguardarEnvios } from "../services/emailService.js";

// Sem SMTP (configurarAmbiente.js), os e-mails são montados mas não saem;
// ficam em emailsSemSmtp para conferirmos destinatário, assunto e conteúdo
describe("E-mails (Nodemailer) e erros centralizados", () => {
  let ana;
  let bruno;
  let carla;

  // E-mails enviados para um endereço, depois que os envios terminarem
  async function emailsPara(email) {
    await aguardarEnvios();
    return emailsSemSmtp.filter((e) => e.para === email);
  }

  beforeAll(async () => {
    await conectar();
    await limpar();
    ana = await criarSessao("Ana Souza");
    bruno = await criarSessao("Bruno Lima");
    carla = await criarSessao("Carla Dias");
  });
  afterAll(desconectar);

  test("o cadastro manda e-mail de boas-vindas", async () => {
    const [boasVindas] = await emailsPara(ana.usuario.email);
    expect(boasVindas.assunto).toBe("Boas-vindas ao TaskFlow!");
    expect(boasVindas.texto).toContain("Olá, Ana!");
  });

  test("avisa quem vira responsável, mas não quem fez a alteração", async () => {
    const resposta = await api()
      .post("/tarefas")
      .set(ana.auth)
      .send({
        titulo: "Revisar contrato",
        responsaveis: [ana.usuario.id, bruno.usuario.id],
      });
    const tarefa = resposta.body;

    const paraBruno = await emailsPara(bruno.usuario.email);
    const aviso = paraBruno.find((e) => e.assunto.includes(tarefa.codigo));
    expect(aviso.assunto).toBe(`Você é responsável pela tarefa ${tarefa.codigo}`);
    expect(aviso.texto).toContain(`http://localhost:5173/tarefas/${tarefa.id}`);

    const paraAna = await emailsPara(ana.usuario.email);
    expect(paraAna.some((e) => e.assunto.includes(tarefa.codigo))).toBe(false);
  });

  test("na edição, só quem entrou agora é avisado", async () => {
    const { body: tarefa } = await api()
      .post("/tarefas")
      .set(ana.auth)
      .send({ titulo: "Atualizar planilha", responsaveis: [bruno.usuario.id] });
    await api()
      .patch(`/tarefas/${tarefa.id}`)
      .set(ana.auth)
      .send({ responsaveis: [bruno.usuario.id, carla.usuario.id] });

    const doBruno = (await emailsPara(bruno.usuario.email)).filter((e) =>
      e.assunto.includes(tarefa.codigo),
    );
    const daCarla = (await emailsPara(carla.usuario.email)).filter((e) =>
      e.assunto.includes(tarefa.codigo),
    );
    expect(doBruno).toHaveLength(1); // só o da criação
    expect(daCarla).toHaveLength(1); // o da edição
  });

  test("o título vai escapado no HTML do e-mail (sem virar código)", async () => {
    const { body: tarefa } = await api()
      .post("/tarefas")
      .set(ana.auth)
      .send({
        titulo: "<script>alert(1)</script>",
        responsaveis: [carla.usuario.id],
      });
    const aviso = (await emailsPara(carla.usuario.email)).find((e) =>
      e.assunto.includes(tarefa.codigo),
    );
    expect(aviso.html).not.toContain("<script>");
    expect(aviso.html).toContain("&lt;script&gt;");
  });

  test("corpo grande demais dá 413 com a mensagem em JSON", async () => {
    const resposta = await api()
      .post("/tarefas")
      .set(ana.auth)
      .send({ titulo: "Grande", descricao: "x".repeat(200 * 1024) });
    expect(resposta.status).toBe(413);
    expect(resposta.body.erro).toBe("O corpo da requisição é grande demais.");
  });

  test("erro inesperado dá 500 genérico, sem detalhes internos", async () => {
    // Uma rota que lança um erro comum (não AppError) passa pelo tratarErros
    const express = (await import("express")).default;
    const { default: tratarErros } = await import(
      "../middlewares/tratarErros.js"
    );
    const request = (await import("supertest")).default;
    const appTeste = express();
    appTeste.get("/quebra", () => {
      throw new Error("detalhe interno do banco");
    });
    appTeste.use(tratarErros);

    const original = console.error;
    console.error = () => {}; // o log do erro é esperado; não polui a saída
    const resposta = await request(appTeste).get("/quebra");
    console.error = original;

    expect(resposta.status).toBe(500);
    expect(resposta.body).toEqual({ erro: "Erro interno do servidor." });
  });
});
