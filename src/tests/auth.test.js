import { api, conectar, limpar, desconectar } from "./ajudantes.js";

// describe agrupa testes; test descreve um comportamento esperado;
// expect(valor).toBe(...) é a conferência (se falhar, o teste falha)
describe("Autenticação (/auth) e rotas protegidas", () => {
  beforeAll(async () => {
    await conectar();
    await limpar();
  });
  afterAll(desconectar);

  const conta = { nome: "Ana", email: "Ana@Teste.com", senha: "senha123" };

  test("cadastro devolve o token e o usuário, sem a senha", async () => {
    const resposta = await api().post("/auth/registro").send(conta);
    expect(resposta.status).toBe(201);
    expect(resposta.body.token).toEqual(expect.any(String));
    expect(resposta.body.usuario).toEqual({
      id: expect.any(String),
      nome: "Ana",
      email: "ana@teste.com", // guardado em minúsculas
    });
    expect(JSON.stringify(resposta.body)).not.toContain("senha");
  });

  test("e-mail repetido, mesmo em maiúsculas, dá 409", async () => {
    const resposta = await api()
      .post("/auth/registro")
      .send({ ...conta, email: "ANA@teste.com" });
    expect(resposta.status).toBe(409);
  });

  test("senha com menos de 6 caracteres dá 400", async () => {
    const resposta = await api()
      .post("/auth/registro")
      .send({ nome: "Bia", email: "bia@teste.com", senha: "123" });
    expect(resposta.status).toBe(400);
  });

  test("login com a senha certa devolve um token", async () => {
    const resposta = await api()
      .post("/auth/login")
      .send({ email: "ana@teste.com", senha: "senha123" });
    expect(resposta.status).toBe(200);
    expect(resposta.body.token).toEqual(expect.any(String));
  });

  test("senha errada e e-mail inexistente dão a mesma mensagem (401)", async () => {
    const senhaErrada = await api()
      .post("/auth/login")
      .send({ email: "ana@teste.com", senha: "errada" });
    const emailInexistente = await api()
      .post("/auth/login")
      .send({ email: "ninguem@teste.com", senha: "senha123" });
    expect(senhaErrada.status).toBe(401);
    expect(emailInexistente.status).toBe(401);
    expect(senhaErrada.body.erro).toBe(emailInexistente.body.erro);
  });

  test("rotas protegidas exigem um token válido (401)", async () => {
    expect((await api().get("/tarefas")).status).toBe(401);
    expect((await api().get("/usuarios")).status).toBe(401);
    const falso = await api()
      .get("/tarefas")
      .set("Authorization", "Bearer token-falso");
    expect(falso.status).toBe(401);
  });

  test("/, /health e /docs.json são públicas", async () => {
    expect((await api().get("/")).status).toBe(200);
    expect((await api().get("/health")).body.mongo).toBe("conectado");
    const docs = await api().get("/docs.json");
    expect(docs.status).toBe(200);
    expect(docs.body.openapi).toBe("3.0.3");
  });
});
