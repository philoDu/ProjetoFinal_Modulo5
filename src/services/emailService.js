import nodemailer from "nodemailer";
import { env } from "../config/env.js";

// Envio de e-mails com o Nodemailer.
// Com SMTP configurado (no desenvolvimento, o Mailtrap, que captura as
// mensagens numa caixa de testes), os e-mails saem de verdade. Sem SMTP,
// o jsonTransport só monta a mensagem: nada sai, e ela aparece no log.
// Regra deste serviço: um e-mail NUNCA quebra a requisição que o causou.

const smtpAtivo = Boolean(env.email.host);

const transportador = smtpAtivo
  ? nodemailer.createTransport({
      host: env.email.host,
      port: env.email.port,
      auth: { user: env.email.usuario, pass: env.email.senha },
    })
  : nodemailer.createTransport({ jsonTransport: true });

// Sem SMTP, os e-mails montados ficam guardados aqui (os testes conferem)
export const emailsSemSmtp = [];

// Envios em andamento, para os testes poderem esperar por eles
const pendentes = new Set();

// Fila: os e-mails saem um de cada vez, com um intervalo mínimo entre eles.
// Servidores de e-mail limitam a frequência (o Mailtrap gratuito recusa
// vários por segundo: "550 Too many emails per second").
const intervaloMs = smtpAtivo ? env.email.intervaloMs : 0;
let fila = Promise.resolve();
let ultimoEnvio = 0;
const esperar = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function enviar({ para, assunto, texto, html }) {
  await transportador.sendMail({
    from: env.email.remetente,
    to: para,
    subject: assunto,
    text: texto, // versão em texto puro, para quem não exibe HTML
    html,
  });
  if (smtpAtivo) {
    console.log(`[EMAIL] Enviado: "${assunto}"`);
    return;
  }
  emailsSemSmtp.push({ para, assunto, texto, html });
  if (env.nodeEnv !== "test") {
    console.log(`[EMAIL] SMTP não configurado, não enviado: "${assunto}"`);
  }
}

// Coloca o e-mail na fila sem esperar por ele (a resposta da API não atrasa)
// e transforma qualquer falha em uma linha de log
function disparar(mensagem) {
  const envio = fila
    .then(async () => {
      const espera = ultimoEnvio + intervaloMs - Date.now();
      if (espera > 0) await esperar(espera);
      try {
        await enviar(mensagem);
      } finally {
        ultimoEnvio = Date.now();
      }
    })
    .catch((erro) => {
      console.error(`[EMAIL] Falha ao enviar "${mensagem.assunto}":`, erro.message);
    })
    .finally(() => pendentes.delete(envio));
  fila = envio; // o próximo e-mail espera este terminar
  pendentes.add(envio);
}

export async function aguardarEnvios() {
  await Promise.all([...pendentes]);
}

// --- modelos das mensagens ---

// Nome, título etc. vêm do usuário: escapar impede que virem HTML no e-mail
function escaparHtml(texto) {
  return String(texto)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Layout comum: estilos inline, porque muitos leitores de e-mail ignoram <style>
function modelo({ titulo, paragrafos, botao }) {
  const corpo = paragrafos
    .map((p) => `<p style="margin:0 0 16px;line-height:1.5">${p}</p>`)
    .join("");
  return `<!doctype html>
<html lang="pt-BR"><body style="margin:0;background:#f8fafc;font-family:Arial,sans-serif;color:#0f172a">
  <div style="max-width:560px;margin:0 auto;padding:32px 16px">
    <p style="margin:0 0 24px;font-size:20px;font-weight:bold;color:#2563eb">✓ TaskFlow</p>
    <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:24px">
      <h1 style="margin:0 0 16px;font-size:20px">${titulo}</h1>
      ${corpo}
      <a href="${botao.url}" style="display:inline-block;background:#2563eb;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 20px;border-radius:8px">${botao.texto}</a>
    </div>
    <p style="margin:24px 0 0;font-size:12px;color:#64748b">Mensagem automática do TaskFlow. Não é preciso responder.</p>
  </div>
</body></html>`;
}

function primeiroNome(nome) {
  return String(nome).trim().split(/\s+/)[0];
}

export function enviarBoasVindas(usuario) {
  const nome = primeiroNome(usuario.nome);
  disparar({
    para: usuario.email,
    assunto: "Boas-vindas ao TaskFlow!",
    texto:
      `Olá, ${nome}!\n\nSua conta no TaskFlow foi criada com o e-mail ` +
      `${usuario.email}. Organize suas tarefas em: ${env.appUrl}\n`,
    html: modelo({
      titulo: `Olá, ${escaparHtml(nome)}!`,
      paragrafos: [
        `Sua conta no TaskFlow foi criada com o e-mail <strong>${escaparHtml(usuario.email)}</strong>.`,
        "Agora você já pode criar tarefas, acompanhar o quadro da equipe e ser atribuído como responsável.",
      ],
      botao: { texto: "Abrir o TaskFlow", url: env.appUrl },
    }),
  });
}

export function avisarResponsavel(responsavel, tarefa) {
  const nome = primeiroNome(responsavel.nome);
  const link = `${env.appUrl}/tarefas/${tarefa.id}`;
  const entrega = tarefa.dataEntrega.split("-").reverse().join("/");
  disparar({
    para: responsavel.email,
    assunto: `Você é responsável pela tarefa ${tarefa.codigo}`,
    texto:
      `Olá, ${nome}!\n\nVocê foi adicionado(a) como responsável pela tarefa ` +
      `${tarefa.codigo} — ${tarefa.titulo} (entrega em ${entrega}).\n` +
      `Veja os detalhes em: ${link}\n`,
    html: modelo({
      titulo: `Olá, ${escaparHtml(nome)}!`,
      paragrafos: [
        "Você foi adicionado(a) como <strong>responsável</strong> por uma tarefa:",
        `<strong>${escaparHtml(tarefa.codigo)} — ${escaparHtml(tarefa.titulo)}</strong><br>Entrega em ${entrega}`,
      ],
      botao: { texto: "Ver a tarefa", url: link },
    }),
  });
}
