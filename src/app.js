import express from "express";
import cors from "cors";
import { estadoBanco } from "./config/database.js";
import logger from "./middlewares/logger.js";
import rotaNaoEncontrada from "./middlewares/rotaNaoEncontrada.js";
import tratarErros from "./middlewares/tratarErros.js";
import tarefasRoutes from "./routes/tarefasRoutes.js";
import { paginaInicial } from "./pages/paginaInicial.js";
import { env } from "./config/env.js";
import usuariosRoutes from "./routes/usuariosRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import autenticar from "./middlewares/autenticar.js";

const app = express();
app.disable("x-powered-by");

app.use(logger);
// O navegador só deixa o front (outro endereço) ler as respostas da API
// se ela autorizar a origem dele; outras origens são bloqueadas
app.use(cors({ origin: env.corsOrigens }));
app.use(express.json());

app.get("/", (_req, res) => {
  res.send(paginaInicial);
});

// 503 sem banco, para a plataforma de hospedagem perceber a falha
app.get("/health", (_req, res) => {
  const mongo = estadoBanco();
  const ok = mongo === "conectado";
  res.status(ok ? 200 : 503).json({
    ok,
    node: process.version,
    uptime: process.uptime(),
    mongo,
    ambiente: env.nodeEnv,
  });
});

// Públicas: /, /health e /auth. O resto exige token.
app.use("/auth", authRoutes);
app.use("/tarefas", autenticar, tarefasRoutes);
app.use("/usuarios", autenticar, usuariosRoutes);
app.use(rotaNaoEncontrada);
app.use(tratarErros);

export default app;
