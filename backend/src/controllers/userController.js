import bcrypt from 'bcryptjs';
import { db } from '../db/database.js';
import { ROLES } from '../utils/constants.js';

export function listUsers(req, res) {
  const users = db.prepare(`
    SELECT id, name, username, role, active, must_change_password, created_at 
    FROM users 
    ORDER BY created_at DESC
  `).all();

  return res.json(users);
}

export function createUser(req, res) {
  const { name, username, password, role } = req.body;

  if (!name || !username || !password || !role) {
    return res.status(400).json({ error: 'Todos os campos (nome, usuário, senha, perfil) são obrigatórios.' });
  }

  const cleanUsername = username.trim().toLowerCase();
  const cleanName = name.trim();

  if (!ROLES.includes(role)) {
    return res.status(400).json({
      error: `Perfil inválido. Deve ser um dos seguintes: ${ROLES.join(', ')}.`
    });
  }

  if (password.length < 8) {
    return res.status(400).json({ error: 'A senha inicial deve ter no mínimo 8 caracteres.' });
  }

  // Check unique username
  const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(cleanUsername);
  if (existing) {
    return res.status(409).json({ error: 'Este nome de usuário já está em uso.' });
  }

  const passwordHash = bcrypt.hashSync(password, 10);

  const info = db.prepare(`
    INSERT INTO users (name, username, password_hash, role, active, must_change_password)
    VALUES (?, ?, ?, ?, 1, 1)
  `).run(cleanName, cleanUsername, passwordHash, role);

  const newUser = db.prepare(`
    SELECT id, name, username, role, active, must_change_password, created_at 
    FROM users 
    WHERE id = ?
  `).get(info.lastInsertRowid);

  return res.status(201).json(newUser);
}

export function getPendingTicketsForUser(req, res) {
  const { id } = req.params;

  const tickets = db.prepare(`
    SELECT id, title, category, priority, status, created_at 
    FROM tickets 
    WHERE assigned_to = ? AND status != 'concluido'
    ORDER BY created_at DESC
  `).all(id);

  return res.json(tickets);
}

export function updateUser(req, res) {
  const { id } = req.params;
  const { role, active } = req.body;

  const user = db.prepare('SELECT id, name, username, role, active FROM users WHERE id = ?').get(id);

  if (!user) {
    return res.status(404).json({ error: 'Usuário não encontrado.' });
  }

  // Prevent admin from deactivating themselves
  if (user.id === req.user.id && active === 0) {
    return res.status(400).json({ error: 'Você não pode desativar seu próprio usuário administrador.' });
  }

  let newRole = user.role;
  let newActive = user.active;

  if (role !== undefined) {
    if (!ROLES.includes(role)) {
      return res.status(400).json({ error: 'Perfil inválido.' });
    }
    newRole = role;
  }

  let warning = null;
  let pendingTickets = [];

  if (active !== undefined) {
    newActive = active ? 1 : 0;

    // Check if deactivating a technician with open tickets
    if (newActive === 0 && user.role === 'tecnico') {
      pendingTickets = db.prepare(`
        SELECT id, title, priority, status 
        FROM tickets 
        WHERE assigned_to = ? AND status != 'concluido'
      `).all(user.id);

      if (pendingTickets.length > 0) {
        warning = `Atenção: Este técnico possui ${pendingTickets.length} ticket(s) em aberto que necessitam de reatribuição.`;
      }
    }

    // If deactivated, revoke their sessions
    if (newActive === 0) {
      db.prepare('UPDATE sessions SET revoked = 1 WHERE user_id = ?').run(user.id);
    }
  }

  db.prepare(`
    UPDATE users 
    SET role = ?, active = ? 
    WHERE id = ?
  `).run(newRole, newActive, id);

  const updatedUser = db.prepare(`
    SELECT id, name, username, role, active, must_change_password, created_at 
    FROM users 
    WHERE id = ?
  `).get(id);

  return res.json({
    user: updatedUser,
    warning,
    pendingTickets
  });
}

export function resetPassword(req, res) {
  const { id } = req.params;
  const { temporaryPassword } = req.body;

  if (!temporaryPassword || temporaryPassword.length < 8) {
    return res.status(400).json({ error: 'A senha temporária deve ter no mínimo 8 caracteres.' });
  }

  const user = db.prepare('SELECT id, username FROM users WHERE id = ?').get(id);
  if (!user) {
    return res.status(404).json({ error: 'Usuário não encontrado.' });
  }

  const newHash = bcrypt.hashSync(temporaryPassword, 10);

  // Update password and set must_change_password = 1
  db.prepare(`
    UPDATE users 
    SET password_hash = ?, must_change_password = 1 
    WHERE id = ?
  `).run(newHash, id);

  // Revoke all active sessions for this user
  db.prepare(`
    UPDATE sessions 
    SET revoked = 1 
    WHERE user_id = ?
  `).run(id);

  return res.json({
    message: `Senha temporária definida para o usuário "${user.username}". Todas as sessões anteriores foram encerradas.`
  });
}