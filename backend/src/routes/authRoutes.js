import { Router } from 'express';
import {
  login,
  logout,
  requestPasswordReset,
  changePassword,
  getMe
} from '../controllers/authController.js';
import { authenticateToken } from '../middlewares/auth.js';
import { loginRateLimiter } from '../middlewares/rateLimiter.js';

const router = Router();

router.post('/login', loginRateLimiter(5, 60 * 1000), login);
router.post('/request-password-reset', requestPasswordReset);

// Protected auth routes
router.get('/me', authenticateToken, getMe);
router.post('/logout', authenticateToken, logout);
router.post('/change-password', authenticateToken, changePassword);

export default router;