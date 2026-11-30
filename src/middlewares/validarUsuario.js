export default function validarUsuario(req, res, next) {
  const { nome, email } = req.body ?? {};
  if (typeof nome !== "string" || nome.trim() === "") {
    return res.status(400).json({ erro: "O nome é obrigatório." });
  }
  if (typeof email !== "string" || email.trim() === "") {
    return res.status(400).json({ erro: "O e-mail é obrigatório." });
  }
  next();
}