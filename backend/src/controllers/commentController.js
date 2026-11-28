import { db } from '../db/database.js';
import { createNotification } from '../utils/notifications.js';

export function addComment(req, res) {
  const { id } = req.params;
  const { message } = req.body;
  const user = req.user;

  if (!message || typeof message !== 'string' || message.trim().length === 0) {
    return res.status(400).json({ error: 'A mensagem do comentário não pode estar vazia.' });
  }

  const cleanMessage = message.trim();

  const ticket = db.prepare('SELECT * FROM tickets WHERE id = ?').get(id);
  if (!ticket) {
    return res.status(404).json({ error: 'Ticket não encontrado.' });
  }

  // Check if ticket is concluded
  if (ticket.status === 'concluido' && user.role !== 'admin') {
    return res.status(403).json({
      error: 'Ticket concluído não aceita novos comentários, exceto do Administrador.'
    });
  }

  // Scoping check
  if (user.role === 'usuario' && ticket.created_by !== user.id) {
    return res.status(403).json({ error: 'Você só pode comentar nos seus próprios tickets.' });
  }

  if (user.role === 'tecnico' && ticket.assigned_to !== user.id) {
    return res.status(403).json({ error: 'Você só pode comentar em tickets que você assumiu.' });
  }

  const info = db.prepare(`
    INSERT INTO ticket_comments (ticket_id, user_id, message)
    VALUES (?, ?, ?)
  `).run(id, user.id, cleanMessage);

  // Update ticket updated_at
  db.prepare('UPDATE tickets SET updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(id);

  // Notifications
  if (user.role === 'tecnico' || user.role === 'admin') {
    // Notify user if not self
    if (ticket.created_by !== user.id) {
      createNotification(
        ticket.created_by,
        'ticket_reply',
        `Nova resposta no seu ticket #${ticket.id} "${ticket.title}" por ${user.name}.`,
        ticket.id,
        user.id
      );
    }
  } else if (user.role === 'usuario') {
    // Notify assigned technician if assigned and not self
    if (ticket.assigned_to && ticket.assigned_to !== user.id) {
      createNotification(
        ticket.assigned_to,
        'ticket_reply',
        `O solicitante respondeu ao ticket #${ticket.id} "${ticket.title}".`,
        ticket.id,
        user.id
      );
    }
  }

  const newComment = db.prepare(`
    SELECT c.id, c.ticket_id, c.user_id, c.message, c.created_at,
           u.name as user_name, u.username as user_username, u.role as user_role
    FROM ticket_comments c
    JOIN users u ON c.user_id = u.id
    WHERE c.id = ?
  `).get(info.lastInsertRowid);

  return res.status(201).json(newComment);
}