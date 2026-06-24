import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { hashPassword, comparePassword, validatePassword } from '../utils/password.js';
import { generateToken } from '../utils/tokens.js';
import { validateEmail, validateUsername, validateName } from '../utils/validation.js';
import { sendMail } from '../services/mail.service.js';
import {
  createUser,
  findUserByEmail,
  findUserByUsername,
  findUserById,
  findUserByVerificationToken,
  findUserByResetToken,
  verifyUserEmail,
  setResetToken,
  updatePassword,
  setUserOnline,
  deleteUser,
  toPublicUser,
} from '../queries/user.queries.js';

const COOKIE_NAME = 'token';
const RESET_TOKEN_HOURS = 1;

export function signToken(userId) {
  return jwt.sign({ sub: userId }, env.jwt.secret, { expiresIn: env.jwt.expiresIn });
}

export function verifyToken(token) {
  return jwt.verify(token, env.jwt.secret);
}

export function setAuthCookie(res, token) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    secure: env.nodeEnv === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export function clearAuthCookie(res) {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    secure: env.nodeEnv === 'production',
    sameSite: 'lax',
  });
}

export async function registerUser({ email, username, lastName, firstName, password }) {
  const validEmail = validateEmail(email);
  const validUsername = validateUsername(username);
  const validLastName = validateName(lastName, 'Nom de famille');
  const validFirstName = validateName(firstName, 'Prénom');

  const passwordErrors = validatePassword(password);
  if (passwordErrors.length > 0) {
    throw ApiError.badRequest(passwordErrors[0], passwordErrors);
  }

  if (await findUserByEmail(validEmail)) {
    throw ApiError.conflict('Cette adresse email est déjà utilisée');
  }

  if (await findUserByUsername(validUsername)) {
    throw ApiError.conflict('Ce nom d\'utilisateur est déjà pris');
  }

  const passwordHash = await hashPassword(password);
  const verificationToken = generateToken();

  const user = await createUser({
    email: validEmail,
    username: validUsername,
    lastName: validLastName,
    firstName: validFirstName,
    passwordHash,
    verificationToken,
  });

  const verifyUrl = `${env.clientUrl}/verify-email?token=${verificationToken}`;

  await sendMail({
    to: validEmail,
    subject: 'Vérifiez votre compte PetMatch',
    text: `Bienvenue sur PetMatch ! Vérifiez votre compte en cliquant sur ce lien : ${verifyUrl}`,
    html: `<p>Bienvenue sur PetMatch !</p><p><a href="${verifyUrl}">Vérifier mon compte</a></p>`,
  });

  return {
    user: toPublicUser(user),
    verificationLink: verifyUrl,
  };
}

export async function verifyEmail(token) {
  if (!token) throw ApiError.badRequest('Token de vérification manquant');

  const user = await findUserByVerificationToken(token);
  if (!user) throw ApiError.badRequest('Lien de vérification invalide ou expiré');

  if (user.is_verified) {
    return toPublicUser(user);
  }

  await verifyUserEmail(user.id);
  const updated = await findUserById(user.id);
  return toPublicUser(updated);
}

export async function loginUser({ username, password }) {
  const validUsername = validateUsername(username);

  const user = await findUserByUsername(validUsername);
  if (!user) {
    throw ApiError.unauthorized('Identifiants incorrects');
  }

  const isValid = await comparePassword(password, user.password_hash);
  if (!isValid) {
    throw ApiError.unauthorized('Identifiants incorrects');
  }

  if (!user.is_verified) {
    throw ApiError.forbidden('Veuillez vérifier votre email avant de vous connecter');
  }

  await setUserOnline(user.id, true);

  const token = signToken(user.id);
  return { token, user: toPublicUser(user) };
}

export async function logoutUser(userId, res) {
  if (userId) {
    await setUserOnline(userId, false);
  }
  clearAuthCookie(res);
}

export async function requestPasswordReset(email) {
  const validEmail = validateEmail(email);
  const user = await findUserByEmail(validEmail);

  if (!user) {
    return { message: 'Si un compte existe avec cet email, un lien de réinitialisation a été envoyé' };
  }

  const resetToken = generateToken();
  const expiresAt = new Date(Date.now() + RESET_TOKEN_HOURS * 60 * 60 * 1000);

  await setResetToken(user.id, resetToken, expiresAt);

  const resetUrl = `${env.clientUrl}/reset-password?token=${resetToken}`;

  await sendMail({
    to: validEmail,
    subject: 'Réinitialisation de votre mot de passe PetMatch',
    text: `Réinitialisez votre mot de passe : ${resetUrl} (valide 1 heure)`,
    html: `<p>Réinitialisez votre mot de passe :</p><p><a href="${resetUrl}">Choisir un nouveau mot de passe</a></p><p>Ce lien expire dans 1 heure.</p>`,
  });

  return { message: 'Si un compte existe avec cet email, un lien de réinitialisation a été envoyé' };
}

export async function resetPassword({ token, password }) {
  if (!token) throw ApiError.badRequest('Token de réinitialisation manquant');

  const passwordErrors = validatePassword(password);
  if (passwordErrors.length > 0) {
    throw ApiError.badRequest(passwordErrors[0], passwordErrors);
  }

  const user = await findUserByResetToken(token);
  if (!user) {
    throw ApiError.badRequest('Lien de réinitialisation invalide ou expiré');
  }

  const passwordHash = await hashPassword(password);
  await updatePassword(user.id, passwordHash);

  return { message: 'Mot de passe mis à jour avec succès' };
}

export async function getCurrentUser(userId) {
  const user = await findUserById(userId);
  if (!user) throw ApiError.unauthorized('Utilisateur introuvable');
  return toPublicUser(user);
}

export async function changePassword(userId, { currentPassword, newPassword }) {
  if (!currentPassword || !newPassword) {
    throw ApiError.badRequest('Mot de passe actuel et nouveau mot de passe requis');
  }

  const user = await findUserById(userId);
  if (!user) throw ApiError.unauthorized('Utilisateur introuvable');

  const isValid = await comparePassword(currentPassword, user.password_hash);
  if (!isValid) {
    throw ApiError.unauthorized('Mot de passe actuel incorrect');
  }

  const passwordErrors = validatePassword(newPassword);
  if (passwordErrors.length > 0) {
    throw ApiError.badRequest(passwordErrors[0], passwordErrors);
  }

  const passwordHash = await hashPassword(newPassword);
  await updatePassword(userId, passwordHash);

  return { message: 'Mot de passe mis à jour avec succès' };
}

export async function deleteAccount(userId, password) {
  if (!password) {
    throw ApiError.badRequest('Mot de passe requis pour supprimer le compte');
  }

  const user = await findUserById(userId);
  if (!user) throw ApiError.unauthorized('Utilisateur introuvable');

  const isValid = await comparePassword(password, user.password_hash);
  if (!isValid) {
    throw ApiError.unauthorized('Mot de passe incorrect');
  }

  const removed = await deleteUser(userId);
  if (!removed) throw ApiError.notFound('Utilisateur introuvable');

  return { message: 'Compte supprimé définitivement' };
}

export { COOKIE_NAME };
