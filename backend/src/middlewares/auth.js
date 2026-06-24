import jwt from 'jsonwebtoken';
import { ApiError } from '../utils/ApiError.js';
import { env } from '../config/env.js';
import { COOKIE_NAME } from '../services/auth.service.js';

export function authenticate(req, _res, next) {
  const token = req.cookies?.[COOKIE_NAME]
    || req.headers.authorization?.replace('Bearer ', '');

  if (!token) {
    return next(ApiError.unauthorized('Authentification requise'));
  }

  try {
    const payload = jwt.verify(token, env.jwt.secret);
    req.userId = payload.sub;
    next();
  } catch {
    next(ApiError.unauthorized('Session invalide ou expirée'));
  }
}

export function optionalAuth(req, _res, next) {
  const token = req.cookies?.[COOKIE_NAME]
    || req.headers.authorization?.replace('Bearer ', '');

  if (!token) {
    return next();
  }

  try {
    const payload = jwt.verify(token, env.jwt.secret);
    req.userId = payload.sub;
  } catch {
    // ignore invalid token
  }

  next();
}
