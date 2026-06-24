import dotenv from 'dotenv';

dotenv.config();

const nodeEnv = process.env.NODE_ENV || 'development';

function buildClientUrls() {
  const urls = (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  if (nodeEnv !== 'production') {
    ['http://localhost:5173', 'http://localhost:5174'].forEach((url) => {
      if (!urls.includes(url)) urls.push(url);
    });
  }

  return urls;
}

const clientUrls = buildClientUrls();

export const env = {
  port: parseInt(process.env.PORT || '4000', 10),
  nodeEnv,
  clientUrl: clientUrls[0],
  clientUrls,

  db: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    name: process.env.DB_NAME || 'matcha',
    user: process.env.DB_USER || 'matcha',
    password: process.env.DB_PASSWORD || 'matcha_password',
  },

  jwt: {
    secret: process.env.JWT_SECRET || 'dev_secret_change_me',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },

  mail: {
    host: process.env.SMTP_HOST || '',
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    user: process.env.SMTP_USER || '',
    password: process.env.SMTP_PASSWORD || '',
    from: process.env.MAIL_FROM || 'Matcha <no-reply@matcha.local>',
  },
};

export const isProd = env.nodeEnv === 'production';

const WEAK_SECRETS = new Set(['dev_secret_change_me', 'change_me_with_a_long_random_string']);

export function validateEnv() {
  if (isProd && WEAK_SECRETS.has(env.jwt.secret)) {
    console.error('[SECURITE] JWT_SECRET doit être défini avec une valeur forte en production.');
    process.exit(1);
  }

  if (isProd && env.db.password === 'matcha_password') {
    console.warn('[SECURITE] Mot de passe DB par défaut détecté en production.');
  }
}
