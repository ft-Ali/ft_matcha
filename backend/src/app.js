import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { env } from './config/env.js';
import { pool } from './config/db.js';
import { notFoundHandler, errorHandler } from './middlewares/error.js';
import { helmetMiddleware, apiRateLimiter } from './middlewares/security.js';
import { authenticate } from './middlewares/auth.js';
import authRoutes from './routes/auth.routes.js';
import profileRoutes from './routes/profile.routes.js';
import discoverRoutes from './routes/discover.routes.js';
import userRoutes from './routes/user.routes.js';
import messageRoutes from './routes/message.routes.js';
import notificationRoutes from './routes/notification.routes.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const UPLOADS_DIR = join(__dirname, '..', 'uploads');
const UPLOAD_FILENAME = /^[a-f0-9]{32}\.(?:jpe?g|png|webp|gif)$/i;

export function createApp() {
  const app = express();

  app.set('trust proxy', true);
  app.use(helmetMiddleware);
  app.use(
    cors({
      origin: env.clientUrls,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  app.use('/api', apiRateLimiter);

  app.get('/uploads/:filename', authenticate, (req, res, next) => {
    const { filename } = req.params;
    if (!UPLOAD_FILENAME.test(filename)) {
      return res.sendStatus(404);
    }

    res.sendFile(filename, { root: UPLOADS_DIR, dotfiles: 'deny' }, (err) => {
      if (err && !res.headersSent) next(err);
    });
  });

  app.get('/api/health', async (req, res, next) => {
    try {
      await pool.query('SELECT 1');
      res.json({ status: 'ok', db: 'connected' });
    } catch (err) {
      next(err);
    }
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/profile', profileRoutes);
  app.use('/api/discover', discoverRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/messages', messageRoutes);
  app.use('/api/notifications', notificationRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
