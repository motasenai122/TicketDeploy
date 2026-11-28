import { db } from '../db/database.js';

export function createNotification(userId, type, message, ticketId = null, relatedUserId = null) {
  try {
    const stmt = db.prepare(`
      INSERT INTO notifications (user_id, type, message, ticket_id, related_user_id)
      VALUES (?, ?, ?, ?, ?)
    `);
    return stmt.run(userId, type, message, ticketId, relatedUserId);
  } catch (error) {
    console.error('[Notification Error] Failed to create notification:', error);
  }
}

export function notifyAdmins(type, message, ticketId = null, relatedUserId = null) {
  try {
    const admins = db.prepare(`
      SELECT id FROM users WHERE role = 'admin' AND active = 1
    `).all();

    for (const admin of admins) {
      createNotification(admin.id, type, message, ticketId, relatedUserId);
    }
  } catch (error) {
    console.error('[Notification Error] Failed to notify admins:', error);
  }
}

export function notifyTechnicians(type, message, ticketId = null, relatedUserId = null) {
  try {
    const technicians = db.prepare(`
      SELECT id FROM users WHERE role = 'tecnico' AND active = 1
    `).all();

    for (const tech of technicians) {
      createNotification(tech.id, type, message, ticketId, relatedUserId);
    }
  } catch (error) {
    console.error('[Notification Error] Failed to notify technicians:', error);
  }
}