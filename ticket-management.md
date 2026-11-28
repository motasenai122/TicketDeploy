# Sistema de Gerenciamento de Tickets (Help Desk)

## Visão Geral
Construção de uma aplicação web completa e funcional de help desk em monorepo (`/backend` e `/frontend`) com autenticação JWT, três perfis de acesso (Admin, Técnico, Usuário), fluxo de status unidirecional com travas no backend, notificações com polling a cada 30 segundos, relatórios analíticos para Admin, e regras rígidas de segurança e escopo.

## Tipo de Projeto
WEB (Full-stack Monorepo: Node.js/Express + SQLite no backend; React + Vite + React Router + Axios no frontend).

## Critérios de Sucesso e Aceite
- [x] Usuário comum visualiza e comenta apenas nos seus tickets; não consegue acessar tickets de outros (403/404); não altera status nem conclui.
- [x] Técnico visualiza apenas seus tickets e tickets sem técnico atribuído (`assigned_to IS NULL`).
- [x] Dois técnicos assumindo o mesmo ticket: operação atômica no SQLite garante que apenas o primeiro consegue e o segundo recebe 409 Conflict.
- [x] Técnico altera status apenas avançando no fluxo (`aberto` → `em_andamento` → `aguardando_usuario` → `resolvido` → `concluido`), sem retroceder e sem reatribuir.
- [x] Admin visualiza todos os tickets, pode reatribuir para outro técnico ou liberar (status volta a `aberto` e `assigned_to = null`), e pode avançar ou retroceder status livremente (ajustando `closed_at`).
- [x] Ticket concluído não aceita novos comentários, exceto de Admin.
- [x] Primeiro acesso / senha resetada: usuário fica com `must_change_password = 1`, redirecionado imediatamente para troca de senha e qualquer outra rota protegida retorna 403 `PASSWORD_CHANGE_REQUIRED`.
- [x] Reset de senha pelo Admin invalida todas as sessões ativas do usuário e define `must_change_password = 1`.
- [x] Logoff invalida a sessão no banco (`revoked = 1`); token reutilizado retorna 401.
- [x] Sino de notificações exibe contador de não lidas, atualiza a cada 30s por polling, marca como lida ao clicar e navega para o destino correspondente.
- [x] Categorias expostas via `GET /api/tickets/categories` e validadas rigidamente no backend (400 se inválida).
- [x] Validações completas no backend via middleware e consultas parametrizadas (sem SQL injection).

## Stack Tecnológica
- **Backend:** Node.js (v22), Express, SQLite (`better-sqlite3`), JWT (`jsonwebtoken`), `bcryptjs`, `cors`, `dotenv`.
- **Frontend:** React (Vite, JS puro sem TypeScript), React Router DOM (v6), Axios, Lucide React (ícones), CSS limpo/modular (sem uso de roxo/violeta, alto contraste e acessibilidade).

## Estrutura de Arquivos
```
GerenciadorTickets/
├── ticket-management.md
├── backend/
│   ├── package.json
│   ├── .env
│   ├── .env.example
│   ├── README.md
│   └── src/
│       ├── server.js
│       ├── db/
│       │   ├── database.js
│       ├── middlewares/
│       │   ├── auth.js
│       │   ├── role.js
│       │   ├── passwordChange.js
│       │   └── rateLimiter.js
│       ├── controllers/
│       │   ├── authController.js
│       │   ├── userController.js
│       │   ├── ticketController.js
│       │   ├── commentController.js
│       │   ├── notificationController.js
│       │   └── reportController.js
│       ├── routes/
│       │   ├── authRoutes.js
│       │   ├── userRoutes.js
│       │   ├── ticketRoutes.js
│       │   ├── notificationRoutes.js
│       │   └── reportRoutes.js
│       └── utils/
│           ├── constants.js
│           └── notifications.js
└── frontend/
    ├── package.json
    ├── vite.config.js
    ├── index.html
    ├── README.md
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── index.css
        ├── services/
        │   └── api.js
        ├── context/
        │   └── AuthContext.jsx
        ├── components/
        │   ├── Layout.jsx
        │   ├── ProtectedRoute.jsx
        │   ├── NotificationBell.jsx
        │   ├── StatusBadge.jsx
        │   ├── PriorityBadge.jsx
        │   ├── RoleBadge.jsx
        │   └── Modal.jsx
        └── pages/
            ├── Login.jsx
            ├── ChangePassword.jsx
            ├── TicketCreate.jsx
            ├── NewTickets.jsx
            ├── MyTickets.jsx
            ├── TicketDetail.jsx
            ├── Reports.jsx
            └── UsersManagement.jsx
```

## Tarefas de Implementação

- [x] **Tarefa 1: Estrutura do Monorepo e Dependências do Backend**
  - INPUT: Especificação do backend.
  - OUTPUT: `/backend/package.json`, `.env`, `.env.example`, dependências instaladas (`express`, `better-sqlite3`, `jsonwebtoken`, `bcryptjs`, `cors`, `dotenv`).
  - VERIFY: `node -e "require('better-sqlite3')"` executa com sucesso.

- [x] **Tarefa 2: Banco de Dados SQLite, Schema e Seed Inicial**
  - INPUT: Especificação das 5 tabelas (`users`, `tickets`, `ticket_comments`, `notifications`, `sessions`).
  - OUTPUT: `backend/src/db/database.js` com Foreign Keys habilitadas, criação automática das tabelas e seed do admin padrão configurado via `.env` (`must_change_password = 1`).
  - VERIFY: Script de inicialização cria o arquivo SQLite e insere o admin seed com hash bcrypt.

- [x] **Tarefa 3: Middlewares de Segurança e Autenticação (JWT, Sessões, Password Change, Rate Limit)**
  - INPUT: Regras de auth, rate limit (5 req/min no login), bloqueio por `must_change_password=1` (código 403 `PASSWORD_CHANGE_REQUIRED`), verificação de sessão revogada/expirada.
  - OUTPUT: Middlewares `auth.js`, `role.js`, `passwordChange.js`, `rateLimiter.js`.
  - VERIFY: Testes de unidade/rota validando rejeição com 401/403.

- [x] **Tarefa 4: Rotas e Controladores de Autenticação e Usuários**
  - INPUT: Endpoints de Auth (`login`, `logout`, `request-password-reset`, `change-password`, `me`) e Users (`GET /api/users`, `POST /api/users`, `PATCH /api/users/:id`, `POST /api/users/:id/reset-password`).
  - OUTPUT: `authController.js`, `userController.js`, rotas e testes.
  - VERIFY: Login gera JWT com session no banco; logout revoga session; reset de senha revoga todas as sessions do usuário; verificação de técnico com tickets abertos ao desativar.

- [x] **Tarefa 5: Rotas e Controladores de Tickets, Comentários, Notificações e Relatórios**
  - INPUT: Endpoints de tickets (`/categories`, `/tickets`, `/tickets/new`, `/tickets/mine`, `/:id`, `/:id/assume`, `/:id/reassign`, `/:id/status`, `DELETE /:id`), comentários, notificações (leitura/read-all) e relatórios analíticos (`/api/reports/summary`).
  - OUTPUT: `ticketController.js`, `commentController.js`, `notificationController.js`, `reportController.js`, `notifications.js` helper.
  - VERIFY: Assumir atômico (`changes === 0 -> 409`), avanço estrito de status para técnico, reatribuição exclusiva do admin com comentário de sistema e notificação, bloqueio de comentário em ticket concluído.

- [x] **Tarefa 6: Inicialização e Dependências do Frontend (Vite + React)**
  - INPUT: Especificação do frontend.
  - OUTPUT: `/frontend/package.json`, `vite.config.js`, dependências (`react`, `react-dom`, `react-router-dom`, `axios`, `lucide-react`).
  - VERIFY: `npm run build` do frontend sem erros.

- [x] **Tarefa 7: Infraestrutura do Frontend (API Client, AuthContext, Layout, Estilos Base)**
  - INPUT: Interceptores Axios (Bearer token, redirecionamento 401 e 403 `PASSWORD_CHANGE_REQUIRED`), contexto de autenticação com persistência segura, layout com sidebar + topbar + sino + logout, sistema de estilos sem roxo.
  - OUTPUT: `api.js`, `AuthContext.jsx`, `Layout.jsx`, `ProtectedRoute.jsx`, `index.css`.
  - VERIFY: Renderização da estrutura base e navegação.

- [x] **Tarefa 8: Telas de Autenticação (Login e Troca Obrigatória de Senha)**
  - INPUT: Tela de Login com modal/link "Solicitar troca da senha" e Tela de Troca Obrigatória de Senha (bloqueia o restante do sistema).
  - OUTPUT: `Login.jsx`, `ChangePassword.jsx`.
  - VERIFY: Fluxo completo de login com primeiro acesso forçando troca de senha e posterior liberação do dashboard.

- [x] **Tarefa 9: Telas de Tickets (Cadastro, Novos Tickets, Meus Tickets, Detalhes)**
  - INPUT: Formulário de criação com categorias da API, fila de novos tickets com botão "Assumir", listagem com busca e filtro por status, tela de detalhes com timeline de comentários, mudança de status permitida e reatribuição para admin.
  - OUTPUT: `TicketCreate.jsx`, `NewTickets.jsx`, `MyTickets.jsx`, `TicketDetail.jsx`.
  - VERIFY: Teste visual e funcional dos 3 perfis interagindo com tickets.

- [x] **Tarefa 10: Telas de Gestão de Usuários e Relatórios de Acompanhamento (Admin)**
  - INPUT: Gestão de usuários (criar, alternar perfil, ativar/desativar com alerta de tickets pendentes, resetar senha com senha temporária) e Relatório com cards e tabelas de métricas.
  - OUTPUT: `UsersManagement.jsx`, `Reports.jsx`.
  - VERIFY: Teste funcional de criação/reset de usuários e visualização das métricas.

- [x] **Tarefa 11: Notificações em Tempo Real (Polling 30s) e Bell Dropdown**
  - INPUT: Componente de sino com contador de não lidas, listagem suspensa, marcar como lida e redirecionamento.
  - OUTPUT: `NotificationBell.jsx` integrado à Topbar.
  - VERIFY: Notificações chegam ao usuário, técnico e admin conforme eventos especificados.

- [x] **Tarefa 12: Teste Ponta a Ponta Automatizado de Todos os Critérios de Aceite**
  - INPUT: Script de teste E2E executando chamadas de API cobrindo todos os cenários críticos (disputa de técnicos, segurança de escopo, logoff invalidando token, bloqueio de primeiro acesso, reatribuição, notificações).
  - OUTPUT: Script de validação e relatório de execução com 100% de sucesso (51/51 asserções aprovadas).
  - VERIFY: Todas as asserções passam.

- [x] **Tarefa 13: Documentação e READMEs**
  - INPUT: Instruções de execução para backend e frontend.
  - OUTPUT: `README.md` na raiz, em `/backend` e em `/frontend`.
  - VERIFY: Instruções claras de variáveis de ambiente, portas e credenciais iniciais.

## ✅ PHASE X COMPLETE
- Testes E2E: ✅ Pass (51/51 asserções aprovadas com 0 falhas)
- Build Frontend: ✅ Pass (`vite build` concluído em 1.5s com 0 erros)
- Ausência de cores proibidas: ✅ Pass (sem roxo/violeta, paleta neutra e profissional)
- Segurança e Regras de Negócio: ✅ Pass (Atomic assume, passwordChange middleware, CORS, rate limiting, queries parametrizadas)
- Data: 14/11/2026