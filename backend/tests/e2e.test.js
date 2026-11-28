process.env.NODE_ENV = 'test';

import app from '../src/server.js';
import { db, initDb } from '../src/db/database.js';
import bcrypt from 'bcryptjs';

let server;
let baseUrl;

async function startServer() {
  return new Promise((resolve) => {
    server = app.listen(0, () => {
      const port = server.address().port;
      baseUrl = `http://localhost:${port}/api`;
      console.log(`[Test Server] Running on ${baseUrl}`);
      resolve();
    });
  });
}

async function stopServer() {
  return new Promise((resolve) => {
    server.close(() => resolve());
  });
}

function resetDatabase() {
  db.exec(`
    DELETE FROM sessions;
    DELETE FROM notifications;
    DELETE FROM ticket_comments;
    DELETE FROM tickets;
    DELETE FROM users;
  `);

  // Re-seed admin
  const passwordHash = bcrypt.hashSync('admin1234', 10);
  db.prepare(`
    INSERT INTO users (name, username, password_hash, role, active, must_change_password)
    VALUES ('Administrador do Sistema', 'admin', ?, 'admin', 1, 1)
  `).run(passwordHash);
}

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✅ PASS: ${message}`);
    passed++;
  } else {
    console.error(`  ❌ FAIL: ${message}`);
    failed++;
  }
}

async function runTests() {
  console.log('=== INICIANDO TESTES DE CRITÉRIOS DE ACEITE DO BACKEND ===\n');
  resetDatabase();
  await startServer();

  try {
    // 1. Initial Admin Login
    console.log('1. Autenticação e Troca Obrigatória de Senha (Admin Seed)');
    const loginRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'admin1234' })
    });
    const loginData = await loginRes.json();
    assert(loginRes.status === 200, 'Login inicial do admin retorna 200');
    assert(loginData.user.must_change_password === 1, 'Admin seed possui must_change_password = 1');
    const adminToken = loginData.token;

    // 2. Blocked routes while must_change_password = 1
    const blockedRes = await fetch(`${baseUrl}/tickets`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const blockedData = await blockedRes.json();
    assert(blockedRes.status === 403, 'Acesso a rota protegida com must_change_password=1 retorna 403');
    assert(blockedData.code === 'PASSWORD_CHANGE_REQUIRED', 'Retorna código PASSWORD_CHANGE_REQUIRED');

    // 3. Password change: validation of same password
    const samePassRes = await fetch(`${baseUrl}/auth/change-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`
      },
      body: JSON.stringify({
        newPassword: 'admin1234',
        confirmPassword: 'admin1234'
      })
    });
    assert(samePassRes.status === 400, 'Rejeita definir a mesma senha temporária anterior (400)');

    // 4. Successful password change
    const validPassRes = await fetch(`${baseUrl}/auth/change-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`
      },
      body: JSON.stringify({
        newPassword: 'admin_NovaSenha@2026',
        confirmPassword: 'admin_NovaSenha@2026'
      })
    });
    assert(validPassRes.status === 200, 'Troca obrigatória de senha bem-sucedida (200)');

    // 5. Subsequent call to change-password must be 403
    const secondChangeRes = await fetch(`${baseUrl}/auth/change-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`
      },
      body: JSON.stringify({
        newPassword: 'outraSenha@123',
        confirmPassword: 'outraSenha@123'
      })
    });
    assert(secondChangeRes.status === 403, 'Após troca, POST /auth/change-password retorna 403');

    // 6. Login again with new password
    const reLoginRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'admin_NovaSenha@2026' })
    });
    const reLoginData = await reLoginRes.json();
    assert(reLoginRes.status === 200, 'Login com nova senha retorna 200');
    assert(reLoginData.user.must_change_password === 0, 'must_change_password agora é 0');
    const activeAdminToken = reLoginData.token;

    // 7. Categories endpoint
    console.log('\n2. Categorias e Criação de Tickets');
    const catRes = await fetch(`${baseUrl}/tickets/categories`, {
      headers: { Authorization: `Bearer ${activeAdminToken}` }
    });
    const categories = await catRes.json();
    assert(catRes.status === 200, 'GET /tickets/categories retorna 200');
    assert(categories.length === 11, 'Retorna as 11 categorias fixas');

    // 8. Admin creates a Técnico and a Usuário
    console.log('\n3. Gestão de Usuários pelo Admin');
    const createTechRes = await fetch(`${baseUrl}/users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${activeAdminToken}`
      },
      body: JSON.stringify({
        name: 'Técnico Silva',
        username: 'tecnico_silva',
        password: 'tecnicoPass123',
        role: 'tecnico'
      })
    });
    const techUser = await createTechRes.json();
    assert(createTechRes.status === 201, 'Admin cria técnico com sucesso (201)');

    const createTech2Res = await fetch(`${baseUrl}/users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${activeAdminToken}`
      },
      body: JSON.stringify({
        name: 'Técnico Souza',
        username: 'tecnico_souza',
        password: 'tecnicoPass123',
        role: 'tecnico'
      })
    });
    const tech2User = await createTech2Res.json();
    assert(createTech2Res.status === 201, 'Admin cria segundo técnico com sucesso (201)');

    const createUserRes = await fetch(`${baseUrl}/users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${activeAdminToken}`
      },
      body: JSON.stringify({
        name: 'Maria Usuária',
        username: 'maria_user',
        password: 'usuarioPass123',
        role: 'usuario'
      })
    });
    const normalUser = await createUserRes.json();
    assert(createUserRes.status === 201, 'Admin cria usuário comum com sucesso (201)');

    // Login as tecnico1, change mandatory password
    const techLogin = await (await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'tecnico_silva', password: 'tecnicoPass123' })
    })).json();
    await fetch(`${baseUrl}/auth/change-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${techLogin.token}` },
      body: JSON.stringify({ newPassword: 'tecnico_Definitiva@1', confirmPassword: 'tecnico_Definitiva@1' })
    });
    const techActiveLogin = await (await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'tecnico_silva', password: 'tecnico_Definitiva@1' })
    })).json();
    const tech1Token = techActiveLogin.token;

    // Login as tecnico2, change mandatory password
    const tech2Login = await (await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'tecnico_souza', password: 'tecnicoPass123' })
    })).json();
    await fetch(`${baseUrl}/auth/change-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tech2Login.token}` },
      body: JSON.stringify({ newPassword: 'tecnico2_Definitiva@1', confirmPassword: 'tecnico2_Definitiva@1' })
    });
    const tech2ActiveLogin = await (await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'tecnico_souza', password: 'tecnico2_Definitiva@1' })
    })).json();
    const tech2Token = tech2ActiveLogin.token;

    // Login as usuario, change mandatory password
    const userLogin = await (await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'maria_user', password: 'usuarioPass123' })
    })).json();
    await fetch(`${baseUrl}/auth/change-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userLogin.token}` },
      body: JSON.stringify({ newPassword: 'maria_Definitiva@1', confirmPassword: 'maria_Definitiva@1' })
    });
    const userActiveLogin = await (await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'maria_user', password: 'maria_Definitiva@1' })
    })).json();
    const userToken = userActiveLogin.token;

    // 9. Invalid category validation
    console.log('\n4. Regras de Negócio e Validações de Ticket');
    const invalidCatRes = await fetch(`${baseUrl}/tickets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userToken}` },
      body: JSON.stringify({
        title: 'Problema com monitor',
        description: 'Meu monitor não liga',
        category: 'Categoria Inexistente Fake',
        priority: 'alta'
      })
    });
    assert(invalidCatRes.status === 400, 'Categoria fora da lista fixa é rejeitada com 400');

    // 10. Valid ticket creation by User
    const createTicketRes = await fetch(`${baseUrl}/tickets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userToken}` },
      body: JSON.stringify({
        title: 'Monitor sem sinal de vídeo',
        description: 'Computador liga mas a tela fica preta com luz piscando',
        category: 'Hardware (computadores, periféricos)',
        priority: 'alta'
      })
    });
    const ticketData = await createTicketRes.json();
    assert(createTicketRes.status === 201, 'Usuário cria ticket com sucesso (201)');
    assert(ticketData.created_by === normalUser.id, 'created_by gravado como id do usuário autenticado');
    assert(ticketData.status === 'aberto', 'Status inicial é "aberto"');
    const ticketId = ticketData.id;

    // Check notifications for technicians and admin
    const techNotifRes = await fetch(`${baseUrl}/notifications`, {
      headers: { Authorization: `Bearer ${tech1Token}` }
    });
    const techNotifs = await techNotifRes.json();
    assert(techNotifs.notifications.some(n => n.type === 'new_ticket'), 'Técnico recebeu notificação de novo ticket');

    // 11. Atomic Ticket Assume Dispute
    console.log('\n5. Disputa Concorrente por Assumir Ticket');
    const [assume1, assume2] = await Promise.all([
      fetch(`${baseUrl}/tickets/${ticketId}/assume`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tech1Token}` }
      }),
      fetch(`${baseUrl}/tickets/${ticketId}/assume`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tech2Token}` }
      })
    ]);

    const status1 = assume1.status;
    const status2 = assume2.status;
    const oneSuccess = (status1 === 200 && status2 === 409) || (status1 === 409 && status2 === 200);
    assert(oneSuccess, 'Apenas um técnico consegue assumir (200) e o outro recebe 409 Conflict');

    // Identify which tech assumed
    const assumedByTech1 = status1 === 200;
    const winnerToken = assumedByTech1 ? tech1Token : tech2Token;
    const loserToken = assumedByTech1 ? tech2Token : tech1Token;

    // 12. Visibility check: Loser technician cannot see ticket in their list or detail
    console.log('\n6. Escopo de Visibilidade por Perfil');
    const loserDetailRes = await fetch(`${baseUrl}/tickets/${ticketId}`, {
      headers: { Authorization: `Bearer ${loserToken}` }
    });
    assert(loserDetailRes.status === 403, 'Técnico não associado não tem acesso ao detalhe do ticket (403)');

    // Create another user to verify user isolation
    const user2Res = await (await fetch(`${baseUrl}/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${activeAdminToken}` },
      body: JSON.stringify({ name: 'Outro Usuário', username: 'outro_user', password: 'userPass1234', role: 'usuario' })
    })).json();
    const user2Login = await (await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'outro_user', password: 'userPass1234' })
    })).json();
    await fetch(`${baseUrl}/auth/change-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${user2Login.token}` },
      body: JSON.stringify({ newPassword: 'outro_Definitiva@1', confirmPassword: 'outro_Definitiva@1' })
    });
    const user2Active = await (await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'outro_user', password: 'outro_Definitiva@1' })
    })).json();

    const strangerAccessRes = await fetch(`${baseUrl}/tickets/${ticketId}`, {
      headers: { Authorization: `Bearer ${user2Active.token}` }
    });
    assert(strangerAccessRes.status === 403, 'Usuário não consegue acessar ticket de outro usuário (403)');

    // 13. Technician status flow rules
    console.log('\n7. Fluxo de Status do Técnico');
    // Try retrograde from em_andamento to aberto -> 400
    const retroRes = await fetch(`${baseUrl}/tickets/${ticketId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${winnerToken}` },
      body: JSON.stringify({ status: 'aberto' })
    });
    assert(retroRes.status === 400, 'Técnico não consegue retroceder status (400)');

    // Try user changing status -> 403
    const userStatusRes = await fetch(`${baseUrl}/tickets/${ticketId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userToken}` },
      body: JSON.stringify({ status: 'resolvido' })
    });
    assert(userStatusRes.status === 403, 'Usuário não consegue alterar status de ticket (403)');

    // Technician advances to resolvido
    const advanceRes = await fetch(`${baseUrl}/tickets/${ticketId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${winnerToken}` },
      body: JSON.stringify({ status: 'resolvido' })
    });
    assert(advanceRes.status === 200, 'Técnico avança status para "resolvido" (200)');

    // Technician concludes ticket
    const concludeRes = await fetch(`${baseUrl}/tickets/${ticketId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${winnerToken}` },
      body: JSON.stringify({ status: 'concluido' })
    });
    const concludedTicket = await concludeRes.json();
    assert(concludeRes.status === 200, 'Técnico conclui ticket (200)');
    assert(concludedTicket.closed_at !== null, 'closed_at é preenchido ao concluir');

    // 14. Comment on concluded ticket
    console.log('\n8. Regras de Comentários em Ticket Concluído');
    const userCommentRes = await fetch(`${baseUrl}/tickets/${ticketId}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userToken}` },
      body: JSON.stringify({ message: 'Ainda estou com dúvida...' })
    });
    assert(userCommentRes.status === 403, 'Usuário não consegue comentar em ticket concluído (403)');

    const techCommentRes = await fetch(`${baseUrl}/tickets/${ticketId}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${winnerToken}` },
      body: JSON.stringify({ message: 'Comentário técnico...' })
    });
    assert(techCommentRes.status === 403, 'Técnico não consegue comentar em ticket concluído (403)');

    const adminCommentRes = await fetch(`${baseUrl}/tickets/${ticketId}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${activeAdminToken}` },
      body: JSON.stringify({ message: 'Comentário administrativo autorizado.' })
    });
    assert(adminCommentRes.status === 201, 'Admin consegue comentar em ticket concluído (201)');

    // 15. Admin reopens and reassigns ticket
    console.log('\n9. Reatribuição e Reabertura pelo Admin');
    const reopenRes = await fetch(`${baseUrl}/tickets/${ticketId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${activeAdminToken}` },
      body: JSON.stringify({ status: 'em_andamento' })
    });
    const reopenedTicket = await reopenRes.json();
    assert(reopenRes.status === 200, 'Admin reabre ticket retrocedendo status (200)');
    assert(reopenedTicket.closed_at === null, 'Ao retroceder de concluído, closed_at é zerado');

    // Admin reassigns to the other technician
    const targetTechId = assumedByTech1 ? tech2User.id : techUser.id;
    const reassignRes = await fetch(`${baseUrl}/tickets/${ticketId}/reassign`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${activeAdminToken}` },
      body: JSON.stringify({ technician_id: targetTechId })
    });
    const reassignedTicket = await reassignRes.json();
    assert(reassignRes.status === 200, 'Admin reatribui ticket para outro técnico (200)');
    assert(reassignedTicket.assigned_to === targetTechId, 'assigned_to atualizado para novo técnico');

    // Check notification for new technician
    const newTechNotifRes = await fetch(`${baseUrl}/notifications`, {
      headers: { Authorization: `Bearer ${loserToken}` }
    });
    const newTechNotifs = await newTechNotifRes.json();
    assert(newTechNotifs.notifications.some(n => n.type === 'ticket_assigned'), 'Novo técnico recebeu notificação "ticket_assigned"');

    // Admin releases ticket
    const releaseRes = await fetch(`${baseUrl}/tickets/${ticketId}/reassign`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${activeAdminToken}` },
      body: JSON.stringify({ technician_id: null })
    });
    const releasedTicket = await releaseRes.json();
    assert(releaseRes.status === 200, 'Admin libera ticket (200)');
    assert(releasedTicket.assigned_to === null, 'assigned_to volta para NULL');
    assert(releasedTicket.status === 'aberto', 'status volta para "aberto"');

    // 16. User notification on comments
    console.log('\n10. Notificação ao Usuário quando Respondido');
    // Admin comments on user ticket
    await fetch(`${baseUrl}/tickets/${ticketId}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${activeAdminToken}` },
      body: JSON.stringify({ message: 'Verificamos seu problema, vamos atender.' })
    });
    const userNotifs = await (await fetch(`${baseUrl}/notifications`, {
      headers: { Authorization: `Bearer ${userToken}` }
    })).json();
    assert(userNotifs.notifications.some(n => n.type === 'ticket_reply'), 'Usuário recebeu notificação de resposta');

    // 17. Request password reset without login
    console.log('\n11. Solicitação de Troca de Senha Pública');
    const resetReqRes = await fetch(`${baseUrl}/auth/request-password-reset`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'maria_user' })
    });
    assert(resetReqRes.status === 200, 'Solicitação pública de troca de senha retorna 200 genérico');

    const adminNotifs = await (await fetch(`${baseUrl}/notifications`, {
      headers: { Authorization: `Bearer ${activeAdminToken}` }
    })).json();
    assert(adminNotifs.notifications.some(n => n.type === 'password_reset_request'), 'Admin recebeu notificação da solicitação de reset');

    // 18. Password reset by admin revoking active sessions
    console.log('\n12. Reset de Senha pelo Admin e Revogação de Sessão');
    const adminResetUserRes = await fetch(`${baseUrl}/users/${normalUser.id}/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${activeAdminToken}` },
      body: JSON.stringify({ temporaryPassword: 'tempNovaSenha@123' })
    });
    assert(adminResetUserRes.status === 200, 'Admin resetou senha com sucesso (200)');

    // The userToken should now be revoked (401)
    const revokedCheck = await fetch(`${baseUrl}/tickets/mine`, {
      headers: { Authorization: `Bearer ${userToken}` }
    });
    assert(revokedCheck.status === 401, 'Sessão anterior do usuário foi revogada após reset pelo admin (401)');

    // 19. Logout revokes token
    console.log('\n13. Logoff Invalida Token');
    const logoutRes = await fetch(`${baseUrl}/auth/logout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${winnerToken}` }
    });
    assert(logoutRes.status === 200, 'Logout retorna 200');

    const reuseTokenRes = await fetch(`${baseUrl}/tickets/mine`, {
      headers: { Authorization: `Bearer ${winnerToken}` }
    });
    assert(reuseTokenRes.status === 401, 'Token utilizado após logoff retorna 401');

    // 20. Reports Summary (Admin only)
    console.log('\n14. Relatório de Acompanhamento (Admin)');
    const reportRes = await fetch(`${baseUrl}/reports/summary`, {
      headers: { Authorization: `Bearer ${activeAdminToken}` }
    });
    const reportData = await reportRes.json();
    assert(reportRes.status === 200, 'GET /reports/summary retorna 200');
    assert(reportData.summary.totalTickets >= 1, 'Total de tickets computado corretamente');
    assert(Array.isArray(reportData.byStatus), 'Relatório agrupa por status');
    assert(Array.isArray(reportData.byPriority), 'Relatório agrupa por prioridade');
    assert(Array.isArray(reportData.byCategory), 'Relatório agrupa por categoria');
    assert(Array.isArray(reportData.byTechnician), 'Relatório agrupa por técnico');

    console.log(`\n=== RESUMO DOS TESTES DO BACKEND: ${passed} PASSOU, ${failed} FALHOU ===\n`);
    if (failed > 0) {
      process.exitCode = 1;
    }
  } catch (error) {
    console.error('Erro fatal durante execução dos testes:', error);
    process.exitCode = 1;
  } finally {
    await stopServer();
  }
}

runTests();