import jwt from 'jsonwebtoken';
import { db } from '../db/database.js';

export function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Token de autenticação não fornecido.' });
  }

  const jwtSecret = process.env.JWT_SECRET || 'gerenciador_tickets_super_secret_key_2026_xyz';

  jwt.verify(token, jwtSecret, (err, decoded) => {
    if (err) {
      return res.status(401).json({ error: 'Token inválido ou expirado.' });
    }

    const { userId, jti } = decoded;

    // Verify session in database
    const session = db.prepare(`
      SELECT id, revoked, expires_at 
      FROM sessions 
      WHERE token_id = ? AND user_id = ?
    `).get(jti, userId);

    if (!session || session.revoked === 1) {
      return res.status(401).json({ error: 'Sessão revogada ou inválida.' });
    }

    if (new Date(session.expires_at) <= new Date()) {
      return res.status(401).json({ error: 'Sessão expirada.' });
    }

    // Verify user is active
    const user = db.prepare(`
      SELECT id, name, username, role, active, must_change_password 
      FROM users 
      WHERE id = ?
    `).get(userId);

    if (!user || user.active === 0) {
      return res.status(401).json({ error: 'Usuário inativo ou inexistente.' });
    }

    req.user = {
      id: user.id,
      name: user.name,
      username: user.username,
      role: user.role,
      active: user.active,
      must_change_password: user.must_change_password,
      jti
    };

    next();
  });
}