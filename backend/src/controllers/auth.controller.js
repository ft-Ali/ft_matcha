import { asyncHandler } from '../utils/ApiError.js';
import { isMailConfigured } from '../services/mail.service.js';
import {
  registerUser,
  verifyEmail,
  loginUser,
  logoutUser,
  requestPasswordReset,
  resetPassword,
  getCurrentUser,
  setAuthCookie,
  clearAuthCookie,
  changePassword,
  deleteAccount,
} from '../services/auth.service.js';

export const register = asyncHandler(async (req, res) => {
  const { email, username, lastName, firstName, password } = req.body;

  const { user, verificationLink } = await registerUser({ email, username, lastName, firstName, password });

  res.status(201).json({
    message: isMailConfigured()
      ? 'Inscription réussie. Vérifiez votre email pour activer votre compte.'
      : 'Inscription réussie. Cliquez sur le lien de vérification ci-dessous (mode dev, SMTP non configuré).',
    user,
    ...(verificationLink && !isMailConfigured() ? { verificationLink } : {}),
  });
});

export const verify = asyncHandler(async (req, res) => {
  const token = req.params.token || req.query.token;
  const user = await verifyEmail(token);

  res.json({
    message: 'Email vérifié avec succès. Vous pouvez maintenant vous connecter.',
    user,
  });
});

export const login = asyncHandler(async (req, res) => {
  const { username, password } = req.body;
  const { token, user } = await loginUser({ username, password });

  setAuthCookie(res, token);

  res.json({ message: 'Connexion réussie', user });
});

export const logout = asyncHandler(async (req, res) => {
  await logoutUser(req.userId, res);
  res.json({ message: 'Déconnexion réussie' });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const result = await requestPasswordReset(email);
  res.json(result);
});

export const resetPasswordHandler = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  const result = await resetPassword({ token, password });
  res.json(result);
});

export const me = asyncHandler(async (req, res) => {
  const user = await getCurrentUser(req.userId);
  res.json({ user });
});

export const changePasswordHandler = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword, confirmPassword } = req.body;
  if (newPassword !== confirmPassword) {
    return res.status(400).json({ error: 'Les mots de passe ne correspondent pas' });
  }
  const result = await changePassword(req.userId, { currentPassword, newPassword });
  res.json(result);
});

export const deleteAccountHandler = asyncHandler(async (req, res) => {
  const { password } = req.body;
  const result = await deleteAccount(req.userId, password);
  clearAuthCookie(res);
  res.json(result);
});
