export default function validarLogin(req, res, next) {
  const { email, senha } = req.body ?? {};
  if (typeof email !== "string" || email.trim() === "") {
    return res.status(400).json({ erro: "O e-mail é obrigatório." });
  }
  if (typeof senha !== "string" || senha === "") {
    return res.status(400).json({ erro: "A senha é obrigatória." });
  }
  next();
}
