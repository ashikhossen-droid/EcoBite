import nodemailer from 'nodemailer';
import { env } from './core.js';

export async function sendMail(to: string, subject: string, text: string): Promise<void> {
  if (env.MAIL_PROVIDER === 'console') {
    if (env.NODE_ENV === 'production') {
      throw new Error('MAIL_PROVIDER=console is refused in production');
    }
    console.log(`[mail:console] to=${to} subject="${subject}" body="${text}"`);
    return;
  }

  const transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
  });

  await transporter.sendMail({ from: env.MAIL_FROM, to, subject, text });
}
