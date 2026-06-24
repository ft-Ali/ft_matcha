import { Router } from 'express';
import { authenticate, optionalAuth } from '../middlewares/auth.js';
import { authRateLimiter } from '../middlewares/security.js';
import {
  register,
  verify,
  login,
  logout,
  forgotPassword,
  resetPasswordHandler,
  me,
  changePasswordHandler,
  deleteAccountHandler,
} from '../controllers/auth.controller.js';

const router = Router();

router.post('/register', authRateLimiter, register);
router.get('/verify/:token', verify);
router.post('/login', authRateLimiter, login);
router.post('/logout', optionalAuth, logout);
router.post('/forgot-password', authRateLimiter, forgotPassword);
router.post('/reset-password', authRateLimiter, resetPasswordHandler);
router.get('/me', authenticate, me);
router.patch('/password', authenticate, authRateLimiter, changePasswordHandler);
router.delete('/account', authenticate, authRateLimiter, deleteAccountHandler);

export default router;
