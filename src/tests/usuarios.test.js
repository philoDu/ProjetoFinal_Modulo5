import {
  api,
  conectar,
  limpar,
  desconectar,
  criarSessao,
} from "./ajudantes.js";

describe("Usuários (/usuarios): RN16 e RN17", () => {
  let ana;
  let bruno;

  beforeAll(async () => {
    await conectar();
    await limpar();
    ana = await criarSessao("Ana");
    bruno = await criarSessao("Bruno");
  });
  afterAll(desconectar);

  test("lista os usuários sem a senha", async () => {
    const resposta = await api().get("/usuarios").set(ana.auth);
    expect(resposta.status).toBe(200);
    expect(resposta.body.map((u) => u.nome)).toEqual(["Ana", "Bruno"]);
    expect(JSON.stringify(resposta.body)).not.toContain("senha");
  });

  test("cada um altera o próprio cadastro (200), não o de outro (403, RN17)", async () => {
    const proprio = await api()
      .patch(`/usuarios/${ana.usuario.id}`)
      .set(ana.auth)
      .send({ nome: "Ana Souza" });
    expect(proprio.status).toBe(200);
    expect(proprio.body.nome).toBe("Ana Souza");

    const deOutro = await api()
      .patch(`/usuarios/${ana.usuario.id}`)
      .set(bruno.auth)
      .send({ nome: "Invasor" });
    expect(deOutro.status).toBe(403);
  });

  test("a senha não muda pelo PATCH", async () => {
    await api()
      .patch(`/usuarios/${ana.usuario.id}`)
      .set(ana.auth)
      .send({ senha: "outra-senha" });
    const login = await api()
      .post("/auth/login")
      .send({ email: ana.usuario.email, senha: "senha123" });
    expect(login.status).toBe(200);
  });

  test("usuário com tarefas não pode ser excluído (409, RN16)", async () => {
    await api().post("/tarefas").set(bruno.auth).send({ titulo: "Do Bruno" });
    const resposta = await api()
      .delete(`/usuarios/${bruno.usuario.id}`)
      .set(bruno.auth);
    expect(resposta.status).toBe(409);
  });

  test("usuário sem tarefas pode se excluir (204)", async () => {
    const resposta = await api()
      .delete(`/usuarios/${ana.usuario.id}`)
      .set(ana.auth);
    expect(resposta.status).toBe(204);
  });
});
