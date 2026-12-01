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
};
