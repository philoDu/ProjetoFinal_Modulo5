import "dotenv/config";

// Localmente os valores vêm do .env; no Render, das variáveis de ambiente
// configuradas no painel do serviço (o .env não vai para o Git nem para lá)
export const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: parseInt(process.env.PORT, 10) || 3000,
  mongodbUri: process.env.MONGODB_URI || "mongodb://localhost:27017/taskflow",
  // Sem valor padrão: um segredo conhecido deixaria qualquer um forjar tokens
  jwtSecret: process.env.JWT_SECRET,
  jwtExpira: process.env.JWT_EXPIRA || "1h",
  // Endereços do front autorizados a chamar a API pelo navegador (CORS),
  // separados por vírgula. Ex.: http://localhost:5173,https://x.github.io
  corsOrigens: (process.env.CORS_ORIGENS || "http://localhost:5173")
    .split(",")
    .map((origem) => origem.trim())
    .filter(Boolean),
  // Endereço do front, usado nos links dos e-mails
  appUrl: (process.env.APP_URL || "http://localhost:5173").replace(/\/$/, ""),
  // SMTP para os e-mails (Mailtrap). Sem SMTP_HOST, o envio fica desligado:
  // as mensagens são montadas e aparecem só no log
  email: {
    host: process.env.SMTP_HOST || "",
    port: parseInt(process.env.SMTP_PORT, 10) || 2525,
    usuario: process.env.SMTP_USUARIO || "",
    senha: process.env.SMTP_SENHA || "",
    remetente:
      process.env.EMAIL_REMETENTE || "TaskFlow <nao-responda@taskflow.app>",
    // Intervalo mínimo entre dois envios (limite de frequência do servidor)
    intervaloMs: parseInt(process.env.EMAIL_INTERVALO_MS, 10) || 1500,
  },
};
