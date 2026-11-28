# Sistema de Gerenciamento de Tickets (Help Desk)

Sistema web completo e funcional para gerenciamento de chamados de suporte técnico (Help Desk), com autenticação JWT, controle rigoroso de escopo em três níveis de acesso (Admin, Técnico, Usuário), notificações por sino com polling de 30s, relatórios gerenciais e infraestrutura simples e limpa.

---

## 🚀 Tecnologias

### Backend
- **Node.js** (v22+) + **Express** (ES Modules)
- **SQLite** (`better-sqlite3`) com Foreign Keys habilitadas e WAL mode
- **Autenticação:** JWT + controle de sessões e revogação ativa no banco (`sessions`)
- **Criptografia:** `bcryptjs` (custo 10)
- **Segurança:** Rate limiting por IP (5 tentativas/min no login), validação rigorosa de enums e queries parametrizadas (proteção contra SQL Injection)

### Frontend
- **React 18** (Vite, JavaScript puro sem TypeScript)
- **React Router DOM v6** (rotas públicas, privadas e protegidas por perfil)
- **Axios** (interceptores automáticos para Bearer token, expiração 401 e código 403 `PASSWORD_CHANGE_REQUIRED`)
- **Lucide React** (ícones)
- **CSS puro:** Design limpo, profissional, alto contraste e acessibilidade (Purple Ban respeitado)

---

## 📁 Estrutura do Monorepo

```
GerenciadorTickets/
├── backend/
│   ├── src/
│   │   ├── controllers/      # auth, user, ticket, comment, notification, report
│   │   ├── db/               # database.js (better-sqlite3 + auto seed)
│   │   ├── middlewares/      # auth (JWT + session check), role, passwordChange, rateLimiter
│   │   ├── routes/           # auth, user, ticket, notification, report
│   │   ├── utils/            # constants (categories, status, roles) e notifications helper
│   │   └── server.js         # Express app, CORS, error handling
│   ├── tests/
│   │   └── e2e.test.js       # Suite de testes E2E automatizada (51 asserções)
│   ├── .env.example
│   ├── package.json
│   └── README.md
├── frontend/
│   ├── src/
│   │   ├── components/       # Layout, ProtectedRoute, NotificationBell, StatusBadge, etc.
│   │   ├── context/          # AuthContext (login, logout, token, checkAuth)
│   │   ├── pages/            # Login, ChangePassword, MyTickets, NewTickets, TicketCreate, TicketDetail, Reports, UsersManagement
│   │   ├── services/         # api.js (Axios instance + interceptors)
│   │   ├── App.jsx           # Roteamento e permissões
│   │   ├── index.css         # Design system e estilização global
│   │   └── main.jsx
│   ├── package.json
│   ├── vite.config.js        # Proxy para /api -> http://localhost:3001
│   └── README.md
├── ticket-management.md      # Plano de arquitetura e tarefas
└── README.md
```

---

## 🔑 Credenciais do Administrador Inicial (Seed)

Na primeira inicialização, o banco de dados SQLite (`tickets.db`) é criado automaticamente e o administrador inicial é inserido:
- **Usuário:** `admin`
- **Senha temporária:** `admin1234`
- **Regra de Primeiro Acesso:** O administrador inicial possui `must_change_password = 1`. No primeiro login, o sistema bloqueia qualquer outra operação e exige a definição de uma nova senha (mínimo de 8 caracteres, diferente da temporária).

---

## ⚙️ Instalação e Execução

### 1. Pré-requisitos
- Node.js (versão 20 ou superior)
- npm

### 2. Configurar Variáveis de Ambiente
No diretório `backend/`, verifique se o arquivo `.env` existe (um padrão já é fornecido):
```env
PORT=3001
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
JWT_SECRET=gerenciador_tickets_super_secret_key_2026_xyz
DB_PATH=./tickets.db
INITIAL_ADMIN_NAME=Administrador do Sistema
INITIAL_ADMIN_USERNAME=admin
INITIAL_ADMIN_PASSWORD=admin1234
```

### 3. Iniciar o Backend
```bash
cd backend
npm install
npm run dev
```
O servidor iniciará em `http://localhost:3001`.

### 4. Iniciar o Frontend
Em outro terminal:
```bash
cd frontend
npm install
npm run dev
```
Acesse a aplicação em `http://localhost:5173`.

---

## 🧪 Testes Automatizados Ponta a Ponta (E2E)

O backend conta com uma suíte de testes de integração automatizada que valida **todos os 20 critérios de aceite e regras de segurança**:

```bash
cd backend
npm run test:e2e
```

### Cenários cobertos:
1. Login inicial do admin e bloqueio de rotas protegidas por `PASSWORD_CHANGE_REQUIRED`.
2. Rejeição de senha temporária idêntica e definição bem-sucedida de nova senha.
3. Bloqueio de nova chamada a `POST /auth/change-password` após conclusão da troca (403).
4. Listagem dinâmica oficial das 11 categorias de chamados (`GET /api/tickets/categories`).
5. Rejeição de categorias fora da lista oficial (400).
6. Criação de usuários com perfis Admin, Técnico e Usuário.
7. **Disputa concorrente por assumir ticket:** operação atômica no SQLite garante que apenas o primeiro técnico assume (200) e o segundo recebe 409 Conflict.
8. **Isolamento de escopo por perfil:** Usuário não consegue acessar ticket de outro usuário (403); Técnico não associado não consegue acessar ticket de outro técnico (403).
9. **Fluxo unidirecional de status para o Técnico:** Técnico só avança (`aberto` → `em_andamento` → `aguardando_usuario` → `resolvido` → `concluido`); tentativa de retroceder é rejeitada (400).
10. **Usuário não altera status:** Tentativa de alteração retorna 403.
11. **Fechamento de chamado:** Preenchimento automático de `closed_at` ao concluir.
12. **Bloqueio de comentários em ticket concluído:** Usuário e técnico são bloqueados (403); Admin tem permissão para comentar (201).
13. **Reabertura e Reatribuição pelo Admin:** Admin reabre retrocedendo status (zerando `closed_at`), reatribui para outro técnico (gerando notificação `ticket_assigned` e comentário de sistema) e libera para a fila geral (retornando a `aberto`, `assigned_to = null` e notificando todos os técnicos).
14. **Notificações automáticas:** Notificação de resposta enviada ao solicitante quando o técnico/admin responde.
15. **Solicitação pública de redefinição de senha:** Mensagem genérica retornada (sem enumeração de usuários) e notificação enviada aos administradores.
16. **Reset administrativo de senha:** Gera nova senha temporária, define `must_change_password = 1` e revoga todas as sessões ativas do usuário.
17. **Revogação de token no Logoff:** Token utilizado após logout retorna 401.
18. **Relatórios gerenciais:** Agregação de totais por status, prioridade, categoria, técnico, tempo médio de resolução em horas e suporte a filtro de período.

---

## 🛡️ Regras de Negócio e Permissões

| Funcionalidade | Usuário Comum | Técnico de Suporte | Administrador |
| :--- | :---: | :---: | :---: |
| Abrir chamado | Sim | Sim | Sim |
| Ver chamados | Apenas os seus | Atribuídos + Fila sem técnico | Todos |
| Assumir chamado da fila | Não | Sim (operação atômica) | Sim |
| Alterar status | Não | Sim (apenas avançar) | Sim (qualquer status) |
| Concluir chamado | Não | Sim (seus chamados) | Sim (qualquer chamado) |
| Comentar em chamado | Apenas os seus | Atribuídos a ele | Qualquer chamado |
| Comentar em chamado concluído | Não | Não | Sim |
| Reatribuir / Liberar técnico | Não | Não | Sim |
| Gestão de usuários e senhas | Não | Não | Sim |
| Relatórios analíticos | Não | Não | Sim |