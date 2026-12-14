import nodemailer, { type Transporter } from "nodemailer";

/**
 * Outgoing email over SMTP, so any provider works: AWS SES (SMTP credentials),
 * Resend (smtp.resend.com), Google Workspace, etc.
 *
 * Env: SMTP_HOST, SMTP_PORT (default 587), SMTP_USER, SMTP_PASS, MAIL_FROM
 * (e.g. "Aureon Capital AI <no-reply@aureoncapitalai.com>").
 *
 * When SMTP_HOST is unset (local dev), emails are not sent: they are written
 * to the server log instead so links can still be tested.
 */
export function emailConfigured(): boolean {
  return Boolean(process.env.SMTP_HOST && process.env.MAIL_FROM);
}

type Mail = { to: string; subject: string; text: string; html?: string };

let transporter: Transporter | null = null;

function getTransporter(): Transporter {
  if (!transporter) {
    const port = Number(process.env.SMTP_PORT ?? 587);
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: process.env.SMTP_USER
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        : undefined,
    });
  }
  return transporter;
}

export async function sendMail(mail: Mail): Promise<void> {
  if (!emailConfigured()) {
    console.info(
      `[mailer] SMTP not configured; email not sent.\n  To: ${mail.to}\n  Subject: ${mail.subject}\n${mail.text}`
    );
    return;
  }
  await getTransporter().sendMail({ from: process.env.MAIL_FROM, ...mail });
}
