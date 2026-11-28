import { Router } from 'express';
import {
  getCategories,
  createTicket,
  listTickets,
  listNewTickets,
  listMyTickets,
  getTicketById,
  assumeTicket,
  reassignTicket,
  updateStatus,
  deleteTicket
} from '../controllers/ticketController.js';
import { addComment } from '../controllers/commentController.js';
import { authenticateToken } from '../middlewares/auth.js';
import { enforcePasswordChange } from '../middlewares/passwordChange.js';
import { requireRole } from '../middlewares/role.js';

const router = Router();

router.use(authenticateToken);
router.use(enforcePasswordChange);

// Public categories to all authenticated users
router.get('/categories', getCategories);

// Specific lists must be defined BEFORE /:id
router.get('/new', requireRole('admin', 'tecnico'), listNewTickets);
router.get('/mine', listMyTickets);

// Main collection routes
router.post('/', createTicket);
router.get('/', listTickets);

// Item routes
router.get('/:id', getTicketById);
router.post('/:id/assume', requireRole('tecnico'), assumeTicket);
router.post('/:id/reassign', requireRole('admin'), reassignTicket);
router.patch('/:id/status', updateStatus);
router.delete('/:id', requireRole('admin'), deleteTicket);

// Comments
router.post('/:id/comments', addComment);

export default router;