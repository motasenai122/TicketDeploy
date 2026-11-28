import { db } from '../db/database.js';
import { CATEGORIES, STATUS_FLOW, PRIORITIES } from '../utils/constants.js';
import { createNotification, notifyAdmins, notifyTechnicians } from '../utils/notifications.js';

export function getCategories(req, res) {
  return res.json(CATEGORIES);
}

export function createTicket(req, res) {
  const { title, description, category, priority } = req.body;

  if (!title || !description || !category || !priority) {
    return res.status(400).json({ error: 'Título, descrição, categoria e prioridade são obrigatórios.' });
  }

  const cleanTitle = title.trim();
  const cleanDescription = description.trim();

  if (cleanTitle.length < 3) {
    return res.status(400).json({ error: 'O título deve ter pelo menos 3 caracteres.' });
  }

  if (cleanDescription.length < 5) {
    return res.status(400).json({ error: 'A descrição deve ter pelo menos 5 caracteres.' });
  }

  if (!CATEGORIES.includes(category)) {
    return res.status(400).json({ error: 'Categoria inválida. Selecione uma categoria válida da lista.' });
  }

  if (!PRIORITIES.includes(priority)) {
    return res.status(400).json({ error: 'Prioridade inválida. Opções: baixa, media, alta.' });
  }

  // created_by is always the authenticated user id
  const createdBy = req.user.id;

  const info = db.prepare(`
    INSERT INTO tickets (title, description, category, priority, status, created_by, assigned_to)
    VALUES (?, ?, ?, ?, 'aberto', ?, NULL)
  `).run(cleanTitle, cleanDescription, category, priority, createdBy);

  const ticketId = info.lastInsertRowid;

  // Notifications:
  // Admin: new ticket created [DEFAULT]
  notifyAdmins(
    'new_ticket',
    `Novo ticket #${ticketId} criado: "${cleanTitle}"`,
    ticketId,
    createdBy
  );

  // Técnico: new ticket without technician assigned
  notifyTechnicians(
    'new_ticket',
    `Novo ticket disponível na fila: #${ticketId} "${cleanTitle}"`,
    ticketId,
    createdBy
  );

  const newTicket = db.prepare(`
    SELECT t.*, 
           u.name as creator_name, u.username as creator_username,
           a.name as assigned_name, a.username as assigned_username
    FROM tickets t
    JOIN users u ON t.created_by = u.id
    LEFT JOIN users a ON t.assigned_to = a.id
    WHERE t.id = ?
  `).get(ticketId);

  return res.status(201).json(newTicket);
}

export function listTickets(req, res) {
  const { status, category, priority, search } = req.query;
  const user = req.user;

  let query = `
    SELECT t.*, 
           u.name as creator_name, u.username as creator_username,
           a.name as assigned_name, a.username as assigned_username
    FROM tickets t
    JOIN users u ON t.created_by = u.id
    LEFT JOIN users a ON t.assigned_to = a.id
    WHERE 1=1
  `;
  const params = [];

  // Role Scoping
  if (user.role === 'usuario') {
    query += ' AND t.created_by = ?';
    params.push(user.id);
  } else if (user.role === 'tecnico') {
    query += ' AND (t.assigned_to = ? OR t.assigned_to IS NULL)';
    params.push(user.id);
  }
  // Admin sees all tickets

  if (status) {
    query += ' AND t.status = ?';
    params.push(status);
  }

  if (category) {
    query += ' AND t.category = ?';
    params.push(category);
  }

  if (priority) {
    query += ' AND t.priority = ?';
    params.push(priority);
  }

  if (search) {
    query += ' AND t.title LIKE ?';
    params.push(`%${search}%`);
  }

  query += ' ORDER BY t.created_at DESC';

  const tickets = db.prepare(query).all(...params);
  return res.json(tickets);
}

export function listNewTickets(req, res) {
  // Only Admin and Técnico can view new tickets queue
  const tickets = db.prepare(`
    SELECT t.*, 
           u.name as creator_name, u.username as creator_username
    FROM tickets t
    JOIN users u ON t.created_by = u.id
    WHERE t.assigned_to IS NULL
    ORDER BY t.created_at DESC
  `).all();

  return res.json(tickets);
}

export function listMyTickets(req, res) {
  const user = req.user;
  let query = `
    SELECT t.*, 
           u.name as creator_name, u.username as creator_username,
           a.name as assigned_name, a.username as assigned_username
    FROM tickets t
    JOIN users u ON t.created_by = u.id
    LEFT JOIN users a ON t.assigned_to = a.id
    WHERE 1=1
  `;
  const params = [];

  if (user.role === 'usuario') {
    query += ' AND t.created_by = ?';
    params.push(user.id);
  } else if (user.role === 'tecnico') {
    query += ' AND t.assigned_to = ?';
    params.push(user.id);
  }
  // Admin = all tickets

  const { status, search } = req.query;
  if (status) {
    query += ' AND t.status = ?';
    params.push(status);
  }
  if (search) {
    query += ' AND t.title LIKE ?';
    params.push(`%${search}%`);
  }

  query += ' ORDER BY t.created_at DESC';

  const tickets = db.prepare(query).all(...params);
  return res.json(tickets);
}

export function getTicketById(req, res) {
  const { id } = req.params;
  const user = req.user;

  const ticket = db.prepare(`
    SELECT t.*, 
           u.name as creator_name, u.username as creator_username,
           a.name as assigned_name, a.username as assigned_username
    FROM tickets t
    JOIN users u ON t.created_by = u.id
    LEFT JOIN users a ON t.assigned_to = a.id
    WHERE t.id = ?
  `).get(id);

  if (!ticket) {
    return res.status(404).json({ error: 'Ticket não encontrado.' });
  }

  // Scoping check
  if (user.role === 'usuario' && ticket.created_by !== user.id) {
    return res.status(403).json({ error: 'Acesso negado a este ticket.' });
  }

  if (user.role === 'tecnico' && ticket.assigned_to !== user.id && ticket.assigned_to !== null) {
    return res.status(403).json({ error: 'Acesso negado: ticket associado a outro técnico.' });
  }

  const comments = db.prepare(`
    SELECT c.id, c.ticket_id, c.user_id, c.message, c.created_at,
           u.name as user_name, u.username as user_username, u.role as user_role
    FROM ticket_comments c
    JOIN users u ON c.user_id = u.id
    WHERE c.ticket_id = ?
    ORDER BY c.created_at ASC
  `).all(id);

  return res.json({
    ...ticket,
    comments
  });
}

export function assumeTicket(req, res) {
  const { id } = req.params;
  const user = req.user;

  if (user.role !== 'tecnico') {
    return res.status(403).json({ error: 'Apenas técnicos podem assumir tickets.' });
  }

  // Check if ticket exists
  const ticket = db.prepare('SELECT id, title, assigned_to FROM tickets WHERE id = ?').get(id);
  if (!ticket) {
    return res.status(404).json({ error: 'Ticket não encontrado.' });
  }

  // Atomic UPDATE
  const updateStmt = db.prepare(`
    UPDATE tickets 
    SET assigned_to = ?, status = 'em_andamento', updated_at = CURRENT_TIMESTAMP 
    WHERE id = ? AND assigned_to IS NULL
  `);

  const result = updateStmt.run(user.id, id);

  if (result.changes === 0) {
    return res.status(409).json({ error: 'Ticket já assumido por outro técnico ou indisponível.' });
  }

  // System comment
  db.prepare(`
    INSERT INTO ticket_comments (ticket_id, user_id, message)
    VALUES (?, ?, ?)
  `).run(id, user.id, `Ticket assumido pelo técnico ${user.name}.`);

  const updatedTicket = db.prepare(`
    SELECT t.*, 
           u.name as creator_name, u.username as creator_username,
           a.name as assigned_name, a.username as assigned_username
    FROM tickets t
    JOIN users u ON t.created_by = u.id
    LEFT JOIN users a ON t.assigned_to = a.id
    WHERE t.id = ?
  `).get(id);

  return res.json(updatedTicket);
}

export function reassignTicket(req, res) {
  const { id } = req.params;
  const { technician_id } = req.body;

  const ticket = db.prepare(`
    SELECT t.*, a.name as old_tech_name 
    FROM tickets t 
    LEFT JOIN users a ON t.assigned_to = a.id 
    WHERE t.id = ?
  `).get(id);

  if (!ticket) {
    return res.status(404).json({ error: 'Ticket não encontrado.' });
  }

  if (technician_id === null || technician_id === undefined || technician_id === '') {
    // Release ticket (assigned_to = NULL, status = 'aberto')
    db.prepare(`
      UPDATE tickets 
      SET assigned_to = NULL, status = 'aberto', updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `).run(id);

    // System comment
    db.prepare(`
      INSERT INTO ticket_comments (ticket_id, user_id, message)
      VALUES (?, ?, ?)
    `).run(id, req.user.id, `Ticket liberado por ${req.user.name} (Admin). Retornado à fila de Novos Tickets.`);

    // Notify all technicians
    notifyTechnicians(
      'new_ticket',
      `O ticket #${id} "${ticket.title}" foi liberado pelo Administrador e está disponível para atendimento.`,
      Number(id),
      req.user.id
    );

    const updated = db.prepare(`
      SELECT t.*, 
             u.name as creator_name, u.username as creator_username,
             a.name as assigned_name, a.username as assigned_username
      FROM tickets t
      JOIN users u ON t.created_by = u.id
      LEFT JOIN users a ON t.assigned_to = a.id
      WHERE t.id = ?
    `).get(id);

    return res.json(updated);
  }

  // Assign to specific technician
  const newTech = db.prepare('SELECT id, name, role, active FROM users WHERE id = ?').get(technician_id);

  if (!newTech) {
    return res.status(404).json({ error: 'Técnico selecionado não foi encontrado.' });
  }

  if (newTech.role !== 'tecnico') {
    return res.status(400).json({ error: 'O usuário selecionado não é um técnico.' });
  }

  if (newTech.active === 0) {
    return res.status(400).json({ error: 'Não é possível atribuir ticket a um técnico inativo.' });
  }

  db.prepare(`
    UPDATE tickets 
    SET assigned_to = ?, updated_at = CURRENT_TIMESTAMP 
    WHERE id = ?
  `).run(newTech.id, id);

  const oldTechDisplay = ticket.old_tech_name || 'Nenhum';
  const commentMsg = `Ticket reatribuído de ${oldTechDisplay} para ${newTech.name} por ${req.user.name} (Admin).`;

  db.prepare(`
    INSERT INTO ticket_comments (ticket_id, user_id, message)
    VALUES (?, ?, ?)
  `).run(id, req.user.id, commentMsg);

  // Notify new technician
  createNotification(
    newTech.id,
    'ticket_assigned',
    `O ticket #${id} "${ticket.title}" foi atribuído a você pelo Administrador.`,
    Number(id),
    req.user.id
  );

  const updated = db.prepare(`
    SELECT t.*, 
           u.name as creator_name, u.username as creator_username,
           a.name as assigned_name, a.username as assigned_username
      FROM tickets t
      JOIN users u ON t.created_by = u.id
      LEFT JOIN users a ON t.assigned_to = a.id
      WHERE t.id = ?
  `).get(id);

  return res.json(updated);
}

export function updateStatus(req, res) {
  const { id } = req.params;
  const { status } = req.body;
  const user = req.user;

  if (!status || !STATUS_FLOW.includes(status)) {
    return res.status(400).json({
      error: `Status inválido. Deve ser um dos seguintes: ${STATUS_FLOW.join(', ')}.`
    });
  }

  const ticket = db.prepare('SELECT * FROM tickets WHERE id = ?').get(id);
  if (!ticket) {
    return res.status(404).json({ error: 'Ticket não encontrado.' });
  }

  // Scoping and status rules
  if (user.role === 'usuario') {
    return res.status(403).json({ error: 'Usuários não têm permissão para alterar o status do ticket.' });
  }

  if (user.role === 'tecnico') {
    if (ticket.assigned_to !== user.id) {
      return res.status(403).json({ error: 'Você só pode alterar o status de tickets atribuídos a você.' });
    }

    const currentIndex = STATUS_FLOW.indexOf(ticket.status);
    const newIndex = STATUS_FLOW.indexOf(status);

    if (newIndex <= currentIndex) {
      return res.status(400).json({
        error: 'Técnico só pode avançar o status no fluxo de atendimento, nunca retroceder.'
      });
    }
  }

  // Admin can change to any status
  let closedAt = ticket.closed_at;

  if (status === 'concluido') {
    closedAt = new Date().toISOString();
  } else if (ticket.status === 'concluido' && status !== 'concluido') {
    // If Admin moves backwards from concluido, resets closed_at
    closedAt = null;
  }

  db.prepare(`
    UPDATE tickets 
    SET status = ?, closed_at = ?, updated_at = CURRENT_TIMESTAMP 
    WHERE id = ?
  `).run(status, closedAt, id);

  // System comment
  db.prepare(`
    INSERT INTO ticket_comments (ticket_id, user_id, message)
    VALUES (?, ?, ?)
  `).run(id, user.id, `Status alterado de "${ticket.status}" para "${status}" por ${user.name} (${user.role}).`);

  const updated = db.prepare(`
    SELECT t.*, 
           u.name as creator_name, u.username as creator_username,
           a.name as assigned_name, a.username as assigned_username
    FROM tickets t
    JOIN users u ON t.created_by = u.id
    LEFT JOIN users a ON t.assigned_to = a.id
    WHERE t.id = ?
  `).get(id);

  return res.json(updated);
}

export function deleteTicket(req, res) {
  const { id } = req.params;

  const ticket = db.prepare('SELECT id FROM tickets WHERE id = ?').get(id);
  if (!ticket) {
    return res.status(404).json({ error: 'Ticket não encontrado.' });
  }

  // ON DELETE CASCADE will remove ticket_comments and notifications referencing ticket_id
  db.prepare('DELETE FROM tickets WHERE id = ?').run(id);

  return res.json({ message: 'Ticket excluído com sucesso.' });
}