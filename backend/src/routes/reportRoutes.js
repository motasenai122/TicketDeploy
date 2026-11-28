import { Router } from 'express';
import { getSummary } from '../controllers/reportController.js';
import { authenticateToken } from '../middlewares/auth.js';
import { enforcePasswordChange } from '../middlewares/passwordChange.js';
import { requireRole } from '../middlewares/role.js';

const router = Router();

router.use(authenticateToken);
router.use(enforcePasswordChange);
router.use(requireRole('admin'));

router.get('/summary', getSummary);

export default router;