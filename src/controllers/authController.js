import * as authService from "../services/authService.js";

export async function registrar(req, res) {
  res.status(201).json(await authService.registrar(req.body));
}

export async function login(req, res) {
  res.json(await authService.login(req.body));
}
