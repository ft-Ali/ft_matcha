import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

let transporter = null;

function getTransporter() {
  if (!env.mail.host) return null;

  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.mail.host,
      port: env.mail.port,
      secure: env.mail.port === 465,
      auth: {
        user: env.mail.user,
        pass: env.mail.password.replace(/\s/g, ''),
      },
    });
  }

  return transporter;
}

export function isMailConfigured() {
  return Boolean(env.mail.host);
}

export async function sendMail({ to, subject, html, text }) {
  const transport = getTransporter();

  if (!transport) {
    console.log('\n--- EMAIL (mode dev, SMTP non configuré) ---');
    console.log(`À      : ${to}`);
    console.log(`Sujet  : ${subject}`);
    console.log(`Contenu: ${text || html}`);
    console.log('--------------------------------------------\n');
    return { sent: false };
  }

  try {
    const info = await transport.sendMail({
      from: env.mail.from,
      to,
      subject,
      html,
      text,
    });

    if (env.nodeEnv !== 'production') {
      console.log(`[SMTP] Email envoyé à ${to} (id: ${info.messageId})`);
    }

    return { sent: true };
  } catch (err) {
    console.error('[SMTP] Échec envoi email:', err.message);
    throw err;
  }
}
