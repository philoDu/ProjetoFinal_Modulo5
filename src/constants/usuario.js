export const FORMATO_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Mínimo igual ao do formulário de cadastro do front (minlength="6")
export const SENHA_MIN = 6;
// O bcrypt só considera os primeiros 72 bytes da senha
export const SENHA_MAX_BYTES = 72;
