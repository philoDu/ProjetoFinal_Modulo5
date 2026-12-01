export default function logger(req, _res, next) {
  // Nos testes automatizados (NODE_ENV=test), o log só poluiria a saída
  if (process.env.NODE_ENV !== "test") {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  }
  next();
}
