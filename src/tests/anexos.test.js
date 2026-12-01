import mongoose from "mongoose";
import {
  api,
  conectar,
  limpar,
  desconectar,
  criarSessao,
} from "./ajudantes.js";

// Os arquivos são criados na memória (Buffer); o .attach do Supertest
// monta o corpo multipart/form-data, como um formulário com arquivos
const texto = Buffer.from("Anotações da reunião.");
const pdf = Buffer.from("%PDF-1.4 teste");

describe("Anexos (/tarefas/:id/anexos): RN19 e RN20", () => {
  let ana;
  let tarefa;

  beforeAll(async () => {
    await conectar();
    await limpar();
    ana = await criarSessao("Ana");
    tarefa = (
      await api().post("/tarefas").set(ana.auth).send({ titulo: "Com anexos" })
    ).body;
  });
  afterAll(desconectar);

  const arquivosNoGridfs = () =>
    mongoose.connection.db.collection("anexos.files").countDocuments();

  test("envia um arquivo pela rota /anexo, com nome acentuado", async () => {
    const resposta = await api()
      .post(`/tarefas/${tarefa.id}/anexo`)
      .set(ana.auth)
      .attach("arquivo", texto, {
        filename: "Anotações.txt",
        contentType: "text/plain",
      });
    expect(resposta.status).toBe(201);
    expect(resposta.body.anexos).toHaveLength(1);
    expect(resposta.body.anexos[0]).toMatchObject({
      nomeOriginal: "Anotações.txt",
      tipo: "text/plain",
      tamanho: texto.length,
      enviadoPor: ana.usuario.id,
    });
    expect(resposta.body.anexos[0].arquivoId).toBeUndefined(); // só no servidor
  });

  test("envia vários pela rota /anexos e baixa o conteúdo idêntico", async () => {
    const resposta = await api()
      .post(`/tarefas/${tarefa.id}/anexos`)
      .set(ana.auth)
      .attach("arquivos", pdf, {
        filename: "manual.pdf",
        contentType: "application/pdf",
      })
      .attach("arquivos", texto, {
        filename: "notas.txt",
        contentType: "text/plain",
      });
    expect(resposta.status).toBe(201);
    expect(resposta.body.anexos).toHaveLength(3);

    const manual = resposta.body.anexos.find((a) => a.nomeOriginal === "manual.pdf");
    const download = await api()
      .get(`/tarefas/${tarefa.id}/anexos/${manual.id}`)
      .set(ana.auth)
      .buffer(true)
      .parse((res, pronto) => {
        const partes = [];
        res.on("data", (parte) => partes.push(parte));
        res.on("end", () => pronto(null, Buffer.concat(partes)));
      });
    expect(download.status).toBe(200);
    expect(download.headers["content-disposition"]).toContain("attachment");
    expect(download.body.equals(pdf)).toBe(true);
  });

  test("recusa tipo não permitido (400)", async () => {
    const resposta = await api()
      .post(`/tarefas/${tarefa.id}/anexo`)
      .set(ana.auth)
      .attach("arquivo", Buffer.from("MZ"), {
        filename: "programa.exe",
        contentType: "application/x-msdownload",
      });
    expect(resposta.status).toBe(400);
    expect(resposta.body.erro).toContain("RN19");
  });

  test("recusa arquivo maior que 5 MB (400)", async () => {
    const grande = Buffer.alloc(5 * 1024 * 1024 + 1);
    const resposta = await api()
      .post(`/tarefas/${tarefa.id}/anexo`)
      .set(ana.auth)
      .attach("arquivo", grande, {
        filename: "grande.png",
        contentType: "image/png",
      });
    expect(resposta.status).toBe(400);
  });

  test("PATCH da tarefa não altera os anexos", async () => {
    const resposta = await api()
      .patch(`/tarefas/${tarefa.id}`)
      .set(ana.auth)
      .send({ titulo: "Com anexos (editada)", anexos: [] });
    expect(resposta.body.anexos).toHaveLength(3);
  });

  test("remover um anexo apaga também o arquivo", async () => {
    const antes = await arquivosNoGridfs();
    const atual = (await api().get(`/tarefas/${tarefa.id}`).set(ana.auth)).body;
    const resposta = await api()
      .delete(`/tarefas/${tarefa.id}/anexos/${atual.anexos[0].id}`)
      .set(ana.auth);
    expect(resposta.status).toBe(200);
    expect(resposta.body.anexos).toHaveLength(2);
    expect(await arquivosNoGridfs()).toBe(antes - 1);
  });

  test("excluir a tarefa apaga os arquivos dos anexos (RN20)", async () => {
    expect(await arquivosNoGridfs()).toBe(2);
    await api().delete(`/tarefas/${tarefa.id}`).set(ana.auth);
    expect(await arquivosNoGridfs()).toBe(0);
  });
});
