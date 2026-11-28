# Gerenciador de Tickets - Frontend

Interface web SPA para o Sistema de Gerenciamento de Tickets (Help Desk), construída com React, Vite e React Router.

## Stack
- **Framework:** React 18 (Vite, JavaScript puro sem TypeScript)
- **Roteamento:** React Router DOM v6
- **Requisições:** Axios com interceptores para JWT (Bearer), expiração (401) e troca obrigatória de senha (403 `PASSWORD_CHANGE_REQUIRED`)
- **Ícones:** Lucide React
- **Estilos:** CSS puro limpo, alto contraste, sem cores proibidas (Purple Ban respeitado)

## Telas Implementadas
1. **Login:** Acesso com usuário e senha + modal de "Solicitar troca da senha" com mensagem genérica de segurança.
2. **Definir Nova Senha:** Tela limpa obrigatória no primeiro acesso ou após reset, forçando troca com mínimo de 8 caracteres e bloqueando o restante da aplicação.
3. **Meus Tickets:** Listagem com escopo por perfil (Usuário = seus tickets; Técnico = atribuídos a ele; Admin = todos), busca por título e filtro por status.
4. **Novos Tickets (Fila de Atendimento):** Visualização exclusiva de tickets sem técnico associado com ação atômica de "Assumir" para técnicos.
5. **Abertura de Chamado:** Formulário com carregamento dinâmico das categorias do backend (`/api/tickets/categories`), prioridade e descrição.
6. **Detalhes do Chamado:** Visualização completa, timeline de comentários, campo de resposta, controles de avanço de status (técnico só avança; admin pode avançar/retroceder), reatribuição/liberação exclusiva de admin e exclusão com modal de confirmação.
7. **Relatório de Acompanhamento (Admin):** Métricas em cards, chamados por status, chamados por prioridade, produtividade por técnico, distribuição por categoria, tempo médio de resolução e filtro por período.
8. **Gestão de Usuários (Admin):** Criação de usuários (com senha inicial e troca obrigatória ativada), alteração de perfil, reset de senha (invalida todas as sessões ativas) e desativação com aviso e listagem de chamados pendentes se for técnico.

## Como Executar

### 1. Instalar dependências
```bash
npm install
```

### 2. Iniciar servidor de desenvolvimento
```bash
npm run dev
```
Acesse em: `http://localhost:5173`

O Vite está configurado com proxy reverso redirecionando chamadas `/api` automaticamente para o backend (`http://localhost:3001`).

### 3. Gerar build de produção
```bash
npm run build
```
Os arquivos otimizados serão gerados na pasta `dist/`.