import { db } from '../db/database.js';

export function listNotifications(req, res) {
  const userId = req.user.id;

  const notifications = db.prepare(`
    SELECT n.*, u.name as related_user_name, u.username as related_user_username
    FROM notifications n
    LEFT JOIN users u ON n.related_user_id = u.id
    WHERE n.user_id = ?
    ORDER BY n.created_at DESC
    LIMIT 100
  `).all(userId);

  const unreadCountRow = db.prepare(`
    SELECT COUNT(*) as count 
    FROM notifications 
    WHERE user_id = ? AND read = 0
  `).get(userId);

  return res.json({
    unreadCount: unreadCountRow ? unreadCountRow.count : 0,
    notifications
  });
}

export function markAsRead(req, res) {
  const { id } = req.params;
  const userId = req.user.id;

  db.prepare(`
    UPDATE notifications 
    SET read = 1 
    WHERE id = ? AND user_id = ?
  `).run(id, userId);

  return res.json({ message: 'Notificação marcada como lida.' });
}

export function markAllAsRead(req, res) {
  const userId = req.user.id;

  db.prepare(`
    UPDATE notifications 
    SET read = 1 
    WHERE user_id = ? AND read = 0
  `).run(userId);

  return res.json({ message: 'Todas as notificações foram marcadas como lidas.' });
}