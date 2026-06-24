import { ApiError } from './ApiError.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_REGEX = /^[a-zA-Z0-9_]{3,30}$/;

export function validateEmail(email) {
  if (!email || !EMAIL_REGEX.test(email.trim())) {
    throw ApiError.badRequest('Adresse email invalide');
  }
  return email.trim().toLowerCase();
}

export function validateUsername(username) {
  const value = username?.trim();
  if (!value || !USERNAME_REGEX.test(value)) {
    throw ApiError.badRequest(
      'Le nom d\'utilisateur doit contenir entre 3 et 30 caractères (lettres, chiffres, _)'
    );
  }
  return value;
}

export function validateName(name, fieldLabel) {
  const value = name?.trim();
  if (!value || value.length < 2 || value.length > 100) {
    throw ApiError.badRequest(`${fieldLabel} invalide`);
  }
  return value;
}

export function sanitizeString(value, maxLength = 255) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}
