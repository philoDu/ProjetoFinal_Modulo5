// Roda antes de cada arquivo de teste, antes de qualquer import da aplicação.
// O dotenv não sobrescreve variáveis que já existem, então estes valores
// valem mesmo com o .env presente: os testes usam um banco SEPARADO
// (taskflow_test), para nunca apagar os dados de desenvolvimento.
process.env.NODE_ENV = "test";
process.env.MONGODB_URI =
  process.env.MONGODB_URI_TESTE || "mongodb://localhost:27017/taskflow_test";
process.env.JWT_SECRET = "segredo-usado-so-nos-testes";
process.env.JWT_EXPIRA = "1h";
// SMTP vazio: os testes nunca mandam e-mail de verdade (nem para o Mailtrap)
process.env.SMTP_HOST = "";
process.env.APP_URL = "http://localhost:5173";
