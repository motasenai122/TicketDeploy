import { Router } from 'express';
import {
  listUsers,
  createUser,
  updateUser,
  resetPassword,
  getPendingTicketsForUser
} from '../controllers/userController.js';
import { authenticateToken } from '../middlewares/auth.js';
import { enforcePasswordChange } from '../middlewares/passwordChange.js';
import { requireRole } from '../middlewares/role.js';

const router = Router();

// All user management routes require admin role and password change cleared
router.use(authenticateToken);
router.use(enforcePasswordChange);
router.use(requireRole('admin'));

router.get('/', listUsers);
router.post('/', createUser);
router.get('/:id/pending-tickets', getPendingTicketsForUser);
router.patch('/:id', updateUser);
router.post('/:id/reset-password', resetPassword);

export default router;