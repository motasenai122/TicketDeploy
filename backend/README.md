# Gerenciador de Tickets - Backend

API RESTful para sistema de gerenciamento de tickets (Help Desk), construída em Node.js com Express e SQLite (`better-sqlite3`).

## Stack
- **Runtime:** Node.js (v22+)
- **Framework:** Express
- **Banco de Dados:** SQLite (`better-sqlite3`) com WAL mode e Foreign Keys ativadas
- **Autenticação:** JWT com controle de sessões e revogação ativa no banco
- **Criptografia:** bcryptjs (cost 10)
- **Segurança:** Rate limiting por IP no login, validações por perfil e troca obrigatória de senha

## Configuração e Variáveis de Ambiente
Crie ou verifique o arquivo `.env` na pasta `backend/` com base no `.env.example`:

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

## Credenciais do Administrador Inicial (Seed)
Na primeira execução, o sistema cria automaticamente as tabelas e o usuário administrador padrão:
- **Usuário:** `admin`
- **Senha temporária:** `admin1234`
- **Observação:** O admin é criado com `must_change_password=1`. No primeiro login, é obrigatório redefinir a senha antes de acessar qualquer outra rota.

## Como Executar

### 1. Instalar dependências
```bash
npm install
```

### 2. Iniciar em desenvolvimento
```bash
npm run dev
```
O servidor estará rodando em `http://localhost:3001` (ou na porta definida em `PORT`).

### 3. Executar testes ponta a ponta (E2E)
```bash
npm run test:e2e
```
Valida todos os 20 critérios de aceite e fluxos de segurança (51 asserções automatizadas).

## Principais Endpoints

### Autenticação (`/api/auth`)
- `POST /api/auth/login` - Login com JWT e sessão gravada
- `POST /api/auth/logout` - Invalida sessão ativa (revoked=1)
- `POST /api/auth/request-password-reset` - Solicitação pública de reset (notifica admins)
- `POST /api/auth/change-password` - Troca obrigatória de senha
- `GET /api/auth/me` - Perfil do usuário autenticado

### Usuários (`/api/users`) - Admin
- `GET /api/users` - Lista usuários
- `POST /api/users` - Cria usuário (admin/tecnico/usuario)
- `GET /api/users/:id/pending-tickets` - Consulta tickets pendentes de técnico
- `PATCH /api/users/:id` - Altera perfil ou ativa/desativa usuário
- `POST /api/users/:id/reset-password` - Reseta senha e derruba sessões

### Tickets (`/api/tickets`)
- `GET /api/tickets/categories` - Lista fixa oficial de categorias
- `POST /api/tickets` - Cria novo ticket (status 'aberto')
- `GET /api/tickets` - Lista tickets respeitando escopo do perfil
- `GET /api/tickets/new` - Fila de tickets sem responsável (Admin e Técnico)
- `GET /api/tickets/mine` - Tickets do usuário/técnico
- `GET /api/tickets/:id` - Detalhe com histórico de comentários
- `POST /api/tickets/:id/assume` - Técnico assume ticket atomicamente
- `POST /api/tickets/:id/reassign` - Admin reatribui ou libera ticket
- `PATCH /api/tickets/:id/status` - Avanço de status (ou qualquer status por Admin)
- `DELETE /api/tickets/:id` - Admin exclui ticket e comentários em cascata
- `POST /api/tickets/:id/comments` - Adiciona comentário ao ticket

### Notificações (`/api/notifications`)
- `GET /api/notifications` - Lista notificações do usuário e contagem de não lidas
- `PATCH /api/notifications/:id/read` - Marca uma notificação como lida
- `PATCH /api/notifications/read-all` - Marca todas como lidas

### Relatórios (`/api/reports`) - Admin
- `GET /api/reports/summary` - Totais por status, prioridade, categoria, técnico e tempo médio de resolução (suporta `?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD`)