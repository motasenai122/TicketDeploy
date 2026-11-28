import { Router } from 'express';
import {
  listNotifications,
  markAsRead,
  markAllAsRead
} from '../controllers/notificationController.js';
import { authenticateToken } from '../middlewares/auth.js';
import { enforcePasswordChange } from '../middlewares/passwordChange.js';

const router = Router();

router.use(authenticateToken);
router.use(enforcePasswordChange);

router.get('/', listNotifications);
router.patch('/read-all', markAllAsRead);
router.patch('/:id/read', markAsRead);

export default router;