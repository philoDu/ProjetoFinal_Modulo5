import {
  api,
  conectar,
  limpar,
  desconectar,
  criarSessao,
} from "./ajudantes.js";

describe("Tarefas (/tarefas): regras de negócio", () => {
  let ana; // sessão { usuario, auth } usada na maioria dos testes

  beforeAll(async () => {
    await conectar();
    await limpar();
    ana = await criarSessao("Ana");
  });
  afterAll(desconectar);

  const criar = (sessao, dados) =>
    api().post("/tarefas").set(sessao.auth).send(dados);

  test("cria só com o título, com os valores padrão (RN01, RN03, RN04)", async () => {
    const resposta = await criar(ana, { titulo: "Primeira tarefa" });
    expect(resposta.status).toBe(201);
    expect(resposta.body).toMatchObject({
      codigo: expect.stringMatching(/^TF-\d+$/),
      tipo: "tarefa",
      status: "a-fazer",
      prioridade: "media",
      responsaveis: [],
      anexos: [],
    });
    expect(resposta.body.dataInicio).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(resposta.body.dataEntrega > resposta.body.dataInicio).toBe(true);
  });

  test("o criador é o usuário do token, mesmo se o corpo disser outro (RN02)", async () => {
    const resposta = await criar(ana, {
      titulo: "Criador forjado",
      criadoPor: "000000000000000000000000",
    });
    expect(resposta.body.criadoPor).toEqual(ana.usuario);
  });

  test("título com menos de 3 caracteres dá 400", async () => {
    expect((await criar(ana, { titulo: "ab" })).status).toBe(400);
  });

  test("entrega antes do início dá 400 (RN05)", async () => {
    const resposta = await criar(ana, {
      titulo: "Datas trocadas",
      dataInicio: "2026-12-10",
      dataEntrega: "2026-12-01",
    });
    expect(resposta.status).toBe(400);
  });

  test("pontos com mais de duas casas dão 400; 2,5 volta como 2.5 (RN12, RN13)", async () => {
    expect((await criar(ana, { titulo: "Pontos", pontos: 1.234 })).status).toBe(
      400,
    );
    const certa = await criar(ana, { titulo: "Pontos", pontos: 2.5 });
    expect(certa.body.pontos).toBe(2.5);
  });

  test("concluir exige solução, pontos e datas (RN14)", async () => {
    const { body: tarefa } = await criar(ana, { titulo: "Para concluir" });
    const resposta = await api()
      .patch(`/tarefas/${tarefa.id}`)
      .set(ana.auth)
      .send({ status: "concluida" });
    expect(resposta.status).toBe(400);
    expect(resposta.body.erro).toContain("solução");
    expect(resposta.body.erro).toContain("pontos");
  });

  test("concluir sem responsável atribui quem concluiu (RN18) e registra a data (RN15)", async () => {
    const { body: tarefa } = await criar(ana, { titulo: "Sem responsável" });
    const bruno = await criarSessao("Bruno");
    const resposta = await api()
      .patch(`/tarefas/${tarefa.id}`)
      .set(bruno.auth)
      .send({ status: "concluida", solucao: "Feito.", pontos: 0 });
    expect(resposta.status).toBe(200);
    expect(resposta.body.responsaveis).toEqual([bruno.usuario]);
    expect(resposta.body.concluidaEm).not.toBeNull();

    const reaberta = await api()
      .patch(`/tarefas/${tarefa.id}`)
      .set(ana.auth)
      .send({ status: "em-andamento" });
    expect(reaberta.body.concluidaEm).toBeNull();
  });

  test("responsável inexistente dá 400", async () => {
    const resposta = await criar(ana, {
      titulo: "Responsável fantasma",
      responsaveis: ["000000000000000000000000"],
    });
    expect(resposta.status).toBe(400);
  });

  test("não vincula a si mesma (RN10) e sai dos vínculos ao ser excluída (RN11)", async () => {
    const { body: a } = await criar(ana, { titulo: "Tarefa A" });
    const { body: b } = await criar(ana, {
      titulo: "Tarefa B",
      vinculadas: [a.id],
    });
    const propria = await api()
      .patch(`/tarefas/${b.id}`)
      .set(ana.auth)
      .send({ vinculadas: [b.id] });
    expect(propria.status).toBe(400);

    expect((await api().delete(`/tarefas/${a.id}`).set(ana.auth)).status).toBe(
      204,
    );
    const depois = await api().get(`/tarefas/${b.id}`).set(ana.auth);
    expect(depois.body.vinculadas).toEqual([]);
    expect((await api().get(`/tarefas/${a.id}`).set(ana.auth)).status).toBe(
      404,
    );
  });

  test("todos veem todas as tarefas; a rota por usuário filtra pelo criador", async () => {
    const carla = await criarSessao("Carla");
    await criar(carla, { titulo: "Tarefa da Carla" });
    const todas = await api().get("/tarefas").set(ana.auth);
    expect(todas.body.some((t) => t.titulo === "Tarefa da Carla")).toBe(true);
    const daCarla = await api()
      .get(`/tarefas/usuario/${carla.usuario.id}`)
      .set(ana.auth);
    expect(daCarla.body.map((t) => t.titulo)).toEqual(["Tarefa da Carla"]);
  });
});
