import app from "./app.js";
import { env } from "./config/env.js";
import { conectarBanco } from "./config/database.js";

// Último nível do tratamento de erros: o que escapa de tudo (fora de uma
// requisição, onde o tratarErros não alcança) fica registrado no log.
// Promessa rejeitada sem catch: registra e segue.
process.on("unhandledRejection", (motivo) => {
  console.error("[PROCESSO] Promessa rejeitada sem tratamento:", motivo);
});
// Exceção não capturada: o processo pode ter ficado num estado inconsistente;
// registra e encerra (o Docker e o Render reiniciam a API)
process.on("uncaughtException", (erro) => {
  console.error("[PROCESSO] Exceção não capturada:", erro);
  process.exit(1);
});

// Fail fast: sem o segredo não há como gerar nem conferir tokens
if (!env.jwtSecret) {
  console.error("[BOOT] A variável JWT_SECRET não está definida.");
  process.exit(1);
}

try {
  await conectarBanco({
    tentativas: env.nodeEnv === "production" ? 5 : Infinity,
  });
} catch (erro) {
  console.error("[BOOT]", erro.message);
  process.exit(1);
}

app.listen(env.port, () => {
  console.log(`Servidor ouvindo na porta ${env.port}`);
});
