import { db } from '../db/database.js';
import { CATEGORIES, STATUS_FLOW, PRIORITIES } from '../utils/constants.js';

export function getSummary(req, res) {
  const { startDate, endDate } = req.query;

  let filterSql = '';
  const filterParams = [];

  if (startDate) {
    filterSql += ' AND t.created_at >= ?';
    filterParams.push(`${startDate} 00:00:00`);
  }

  if (endDate) {
    filterSql += ' AND t.created_at <= ?';
    filterParams.push(`${endDate} 23:59:59`);
  }

  // Total tickets
  const totalRow = db.prepare(`
    SELECT COUNT(*) as count FROM tickets t WHERE 1=1 ${filterSql}
  `).get(...filterParams);
  const totalTickets = totalRow ? totalRow.count : 0;

  // Tickets without assigned technician
  const unassignedRow = db.prepare(`
    SELECT COUNT(*) as count FROM tickets t WHERE t.assigned_to IS NULL ${filterSql}
  `).get(...filterParams);
  const unassignedTickets = unassignedRow ? unassignedRow.count : 0;

  // By Status
  const statusRows = db.prepare(`
    SELECT t.status, COUNT(*) as count 
    FROM tickets t 
    WHERE 1=1 ${filterSql}
    GROUP BY t.status
  `).all(...filterParams);

  const byStatus = STATUS_FLOW.map(s => {
    const found = statusRows.find(r => r.status === s);
    return { status: s, count: found ? found.count : 0 };
  });

  // By Priority
  const priorityRows = db.prepare(`
    SELECT t.priority, COUNT(*) as count 
    FROM tickets t 
    WHERE 1=1 ${filterSql}
    GROUP BY t.priority
  `).all(...filterParams);

  const byPriority = PRIORITIES.map(p => {
    const found = priorityRows.find(r => r.priority === p);
    return { priority: p, count: found ? found.count : 0 };
  });

  // By Category
  const categoryRows = db.prepare(`
    SELECT t.category, COUNT(*) as count 
    FROM tickets t 
    WHERE 1=1 ${filterSql}
    GROUP BY t.category
  `).all(...filterParams);

  const byCategory = CATEGORIES.map(c => {
    const found = categoryRows.find(r => r.category === c);
    return { category: c, count: found ? found.count : 0 };
  });

  // By Technician
  const technicians = db.prepare(`
    SELECT u.id, u.name, u.username, u.active,
           COUNT(t.id) as total_assigned,
           SUM(CASE WHEN t.status = 'concluido' THEN 1 ELSE 0 END) as concluded_count,
           SUM(CASE WHEN t.status IN ('em_andamento', 'aguardando_usuario', 'resolvido') THEN 1 ELSE 0 END) as in_progress_count
    FROM users u
    LEFT JOIN tickets t ON t.assigned_to = u.id ${filterSql}
    WHERE u.role = 'tecnico'
    GROUP BY u.id, u.name, u.username, u.active
    ORDER BY total_assigned DESC
  `).all(...filterParams);

  // Average resolution time (in hours)
  const avgTimeRow = db.prepare(`
    SELECT 
      AVG((julianday(t.closed_at) - julianday(t.created_at)) * 24) as avg_hours,
      COUNT(*) as closed_count
    FROM tickets t
    WHERE t.closed_at IS NOT NULL ${filterSql}
  `).get(...filterParams);

  const avgHours = avgTimeRow && avgTimeRow.avg_hours ? Number(avgTimeRow.avg_hours.toFixed(2)) : 0;
  const closedCount = avgTimeRow ? avgTimeRow.closed_count : 0;

  return res.json({
    period: {
      startDate: startDate || null,
      endDate: endDate || null
    },
    summary: {
      totalTickets,
      unassignedTickets,
      concludedTickets: closedCount,
      avgResolutionHours: avgHours
    },
    byStatus,
    byPriority,
    byCategory,
    byTechnician: technicians.map(t => ({
      id: t.id,
      name: t.name,
      username: t.username,
      active: t.active,
      totalAssigned: t.total_assigned || 0,
      concludedCount: t.concluded_count || 0,
      inProgressCount: t.in_progress_count || 0
    }))
  });
}