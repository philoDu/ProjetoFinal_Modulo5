export default function logger(req, _res, next) {
  // Nos testes automatizados (NODE_ENV=test), o log só poluiria a saída.
  // O /health fica de fora: o Render o chama a cada poucos segundos para
  // saber se a API está viva, e essas linhas esconderiam as requisições reais
  const silencioso = process.env.NODE_ENV === "test" || req.path === "/health";
  if (!silencioso) {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  }
  next();
}
