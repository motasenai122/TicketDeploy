import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { db } from '../db/database.js';
import { notifyAdmins } from '../utils/notifications.js';

export function login(req, res) {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Usuário e senha são obrigatórios.' });
  }

  const user = db.prepare(`
    SELECT id, name, username, password_hash, role, active, must_change_password 
    FROM users 
    WHERE username = ?
  `).get(username.trim());

  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: 'Credenciais inválidas.' });
  }

  if (user.active === 0) {
    return res.status(401).json({ error: 'Usuário inativo. Contate o administrador.' });
  }

  const jti = crypto.randomUUID();
  const jwtSecret = process.env.JWT_SECRET || 'gerenciador_tickets_super_secret_key_2026_xyz';
  
  // 8 hours expiration
  const token = jwt.sign(
    { userId: user.id, username: user.username, role: user.role, jti },
    jwtSecret,
    { expiresIn: '8h' }
  );

  const expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString();

  db.prepare(`
    INSERT INTO sessions (user_id, token_id, expires_at, revoked)
    VALUES (?, ?, ?, 0)
  `).run(user.id, jti, expiresAt);

  return res.json({
    token,
    user: {
      id: user.id,
      name: user.name,
      username: user.username,
      role: user.role,
      must_change_password: user.must_change_password
    }
  });
}

export function logout(req, res) {
  if (req.user && req.user.jti) {
    db.prepare(`
      UPDATE sessions 
      SET revoked = 1 
      WHERE token_id = ? AND user_id = ?
    `).run(req.user.jti, req.user.id);
  }

  return res.json({ message: 'Logout realizado com sucesso.' });
}

export function requestPasswordReset(req, res) {
  const { username } = req.body;

  if (username && typeof username === 'string') {
    const user = db.prepare(`
      SELECT id, name, username 
      FROM users 
      WHERE username = ?
    `).get(username.trim());

    if (user) {
      notifyAdmins(
        'password_reset_request',
        `O usuário "${user.username}" (${user.name}) solicitou redefinição de senha.`,
        null,
        user.id
      );
    }
  }

  // Generic message always returned to avoid username enumeration
  return res.json({
    message: 'Se o usuário informado existir no sistema, os administradores receberão a solicitação de redefinição de senha.'
  });
}

export function changePassword(req, res) {
  // Only allowed if must_change_password=1
  const currentUser = db.prepare(`
    SELECT id, password_hash, must_change_password 
    FROM users 
    WHERE id = ?
  `).get(req.user.id);

  if (!currentUser || currentUser.must_change_password !== 1) {
    return res.status(403).json({
      error: 'A troca de senha obrigatória só é permitida quando o status for pendente.'
    });
  }

  const newPassword = req.body.newPassword || req.body.password;
  const confirmPassword = req.body.confirmPassword;

  if (!newPassword || !confirmPassword) {
    return res.status(400).json({ error: 'Nova senha e confirmação são obrigatórias.' });
  }

  if (newPassword.length < 8) {
    return res.status(400).json({ error: 'A nova senha deve ter no mínimo 8 caracteres.' });
  }

  if (newPassword !== confirmPassword) {
    return res.status(400).json({ error: 'A nova senha e a confirmação não conferem.' });
  }

  if (bcrypt.compareSync(newPassword, currentUser.password_hash)) {
    return res.status(400).json({
      error: 'A nova senha deve ser diferente da senha temporária anterior.'
    });
  }

  const newHash = bcrypt.hashSync(newPassword, 10);

  db.prepare(`
    UPDATE users 
    SET password_hash = ?, must_change_password = 0 
    WHERE id = ?
  `).run(newHash, req.user.id);

  return res.json({
    message: 'Senha definida com sucesso. Seu acesso normal foi liberado.'
  });
}

export function getMe(req, res) {
  const user = db.prepare(`
    SELECT id, name, username, role, active, must_change_password, created_at 
    FROM users 
    WHERE id = ?
  `).get(req.user.id);

  if (!user) {
    return res.status(404).json({ error: 'Usuário não encontrado.' });
  }

  return res.json(user);
}