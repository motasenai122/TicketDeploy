import React, { useState, useEffect } from 'react';
import { 
  Users, 
  UserPlus, 
  KeyRound, 
  UserCheck, 
  UserX, 
  AlertTriangle, 
  CheckCircle, 
  Shield, 
  Edit3 
} from 'lucide-react';
import api from '../services/api';
import RoleBadge from '../components/RoleBadge';
import Modal from '../components/Modal';

export default function UsersManagement() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Create User Modal
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState('usuario');
  const [creating, setCreating] = useState(false);

  // Edit Role Modal
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [editRole, setEditRole] = useState('');
  const [updatingRole, setUpdatingRole] = useState(false);

  // Reset Password Modal
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetTempPassword, setResetTempPassword] = useState('');
  const [resetting, setResetting] = useState(false);

  // Deactivate Technician with Pending Tickets Warning Modal
  const [deactivateModalOpen, setDeactivateModalOpen] = useState(false);
  const [deactivatingUser, setDeactivatingUser] = useState(null);
  const [pendingTickets, setPendingTickets] = useState([]);
  const [deactivating, setDeactivating] = useState(false);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get('/users');
      setUsers(res.data || []);
    } catch (err) {
      setError('Erro ao listar usuários do sistema.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setCreating(true);
    setError('');

    try {
      await api.post('/users', {
        name: newName,
        username: newUsername,
        password: newPassword,
        role: newRole
      });

      setSuccessMsg(`Usuário "${newUsername}" criado com sucesso!`);
      setCreateModalOpen(false);
      setNewName('');
      setNewUsername('');
      setNewPassword('');
      setNewRole('usuario');
      fetchUsers();
    } catch (err) {
      setError(err.response?.data?.error || 'Erro ao criar usuário.');
    } finally {
      setCreating(false);
    }
  };

  const handleEditRole = async (e) => {
    e.preventDefault();
    setUpdatingRole(true);
    setError('');

    try {
      await api.patch(`/users/${selectedUser.id}`, { role: editRole });
      setSuccessMsg(`Perfil do usuário "${selectedUser.username}" atualizado com sucesso!`);
      setEditModalOpen(false);
      fetchUsers();
    } catch (err) {
      setError(err.response?.data?.error || 'Erro ao alterar perfil.');
    } finally {
      setUpdatingRole(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setResetting(true);
    setError('');

    try {
      await api.post(`/users/${selectedUser.id}/reset-password`, {
        temporaryPassword: resetTempPassword
      });

      setSuccessMsg(`Senha temporária definida para "${selectedUser.username}". Sessões anteriores foram revogadas.`);
      setResetModalOpen(false);
      setResetTempPassword('');
      fetchUsers();
    } catch (err) {
      setError(err.response?.data?.error || 'Erro ao resetar senha.');
    } finally {
      setResetting(false);
    }
  };

  // Toggle active or trigger deactivation check
  const handleToggleActiveClick = async (u) => {
    setError('');
    setSuccessMsg('');

    if (u.active === 1) {
      // Deactivating
      if (u.role === 'tecnico') {
        try {
          const res = await api.get(`/users/${u.id}/pending-tickets`);
          setPendingTickets(res.data || []);
          setDeactivatingUser(u);
          setDeactivateModalOpen(true);
          return;
        } catch (err) {
          console.error(err);
        }
      }

      // Normal deactivation
      executeToggleActive(u, 0);
    } else {
      // Activating
      executeToggleActive(u, 1);
    }
  };

  const executeToggleActive = async (targetUser, newActiveVal) => {
    try {
      const res = await api.patch(`/users/${targetUser.id}`, { active: newActiveVal });
      if (res.data.warning) {
        setSuccessMsg(`Status alterado: ${res.data.warning}`);
      } else {
        setSuccessMsg(`Usuário "${targetUser.username}" ${newActiveVal ? 'ativado' : 'desativado'} com sucesso!`);
      }
      setDeactivateModalOpen(false);
      fetchUsers();
    } catch (err) {
      setError(err.response?.data?.error || 'Erro ao alterar status do usuário.');
    }
  };

  return (
    <div className="page-wrapper">
      <div className="card-header" style={{ marginBottom: '24px' }}>
        <div>
          <h1 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Users size={26} color="var(--color-primary)" />
            Gestão de Usuários
          </h1>
          <p style={{ color: 'var(--color-slate-500)', fontSize: '0.88rem', marginTop: '4px' }}>
            Cadastre novos usuários, altere perfis, resete senhas e gerencie acessos
          </p>
        </div>

        <button
          onClick={() => setCreateModalOpen(true)}
          className="btn btn-primary btn-sm"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
        >
          <UserPlus size={16} /> Novo Usuário
        </button>
      </div>

      {successMsg && (
        <div className="alert alert-success">
          <CheckCircle size={18} />
          <span>{successMsg}</span>
        </div>
      )}

      {error && (
        <div className="alert alert-danger">
          <AlertTriangle size={18} />
          <span>{error}</span>
        </div>
      )}

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: '40px', textAlign: 'center', color: 'var(--color-slate-500)' }}>
            Carregando usuários...
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table">
              <thead>
                <tr>
                  <th>Nome Completo</th>
                  <th>Nome de Usuário</th>
                  <th>Perfil de Acesso</th>
                  <th>Status</th>
                  <th>Troca Pendente</th>
                  <th>Cadastrado em</th>
                  <th style={{ textAlign: 'right', width: '220px' }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <strong style={{ color: 'var(--color-slate-900)' }}>{u.name}</strong>
                    </td>
                    <td>
                      <span style={{ color: 'var(--color-slate-600)', fontFamily: 'monospace' }}>
                        @{u.username}
                      </span>
                    </td>
                    <td>
                      <RoleBadge role={u.role} />
                    </td>
                    <td>
                      <span className={`badge ${u.active ? 'badge-status-resolvido' : 'badge-status-concluido'}`}>
                        {u.active ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>
                    <td>
                      {u.must_change_password === 1 ? (
                        <span style={{ color: 'var(--color-warning)', fontWeight: 600, fontSize: '0.82rem' }}>
                          Sim (1º Acesso)
                        </span>
                      ) : (
                        <span style={{ color: 'var(--color-slate-400)', fontSize: '0.82rem' }}>Não</span>
                      )}
                    </td>
                    <td style={{ fontSize: '0.8rem', color: 'var(--color-slate-500)' }}>
                      {new Date(u.created_at).toLocaleDateString('pt-BR')}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                        {/* Edit Role Button */}
                        <button
                          className="btn btn-outline btn-sm"
                          style={{ padding: '4px 8px' }}
                          title="Alterar Perfil"
                          onClick={() => {
                            setSelectedUser(u);
                            setEditRole(u.role);
                            setEditModalOpen(true);
                          }}
                        >
                          <Edit3 size={14} />
                        </button>

                        {/* Reset Password Button */}
                        <button
                          className="btn btn-secondary btn-sm"
                          style={{ padding: '4px 8px' }}
                          title="Resetar Senha"
                          onClick={() => {
                            setSelectedUser(u);
                            setResetTempPassword('');
                            setResetModalOpen(true);
                          }}
                        >
                          <KeyRound size={14} />
                        </button>

                        {/* Toggle Active Button */}
                        <button
                          className={`btn btn-sm ${u.active ? 'btn-danger' : 'btn-success'}`}
                          style={{ padding: '4px 10px' }}
                          title={u.active ? 'Desativar Usuário' : 'Ativar Usuário'}
                          onClick={() => handleToggleActiveClick(u)}
                        >
                          {u.active ? <UserX size={14} /> : <UserCheck size={14} />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create User Modal */}
      <Modal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title="Cadastrar Novo Usuário"
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setCreateModalOpen(false)}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleCreateUser}
              disabled={creating}
            >
              {creating ? 'Cadastrando...' : 'Cadastrar Usuário'}
            </button>
          </>
        }
      >
        <form onSubmit={handleCreateUser}>
          <div className="form-group">
            <label className="form-label">Nome Completo *</label>
            <input
              type="text"
              className="form-input"
              placeholder="Ex: João da Silva"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Nome de Usuário (login) *</label>
            <input
              type="text"
              className="form-input"
              placeholder="Ex: joao.silva"
              value={newUsername}
              onChange={(e) => setNewUsername(e.target.value)}
              required
            />
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Perfil de Acesso *</label>
              <select
                className="form-select"
                value={newRole}
                onChange={(e) => setNewRole(e.target.value)}
                required
              >
                <option value="usuario">Usuário Comum</option>
                <option value="tecnico">Técnico de Suporte</option>
                <option value="admin">Administrador</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Senha Inicial *</label>
              <input
                type="password"
                className="form-input"
                placeholder="Mínimo 8 caracteres"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </div>
          </div>
          <div className="form-helper">
            O usuário será criado com a flag de troca obrigatória de senha ativada (must_change_password = 1).
          </div>
        </form>
      </Modal>

      {/* Edit Role Modal */}
      <Modal
        isOpen={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        title={`Alterar Perfil: ${selectedUser?.name}`}
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setEditModalOpen(false)}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleEditRole}
              disabled={updatingRole}
            >
              {updatingRole ? 'Salvando...' : 'Salvar Alteração'}
            </button>
          </>
        }
      >
        <div className="form-group">
          <label className="form-label">Selecione o Novo Perfil</label>
          <select
            className="form-select"
            value={editRole}
            onChange={(e) => setEditRole(e.target.value)}
          >
            <option value="usuario">Usuário</option>
            <option value="tecnico">Técnico</option>
            <option value="admin">Administrador</option>
          </select>
        </div>
      </Modal>

      {/* Reset Password Modal */}
      <Modal
        isOpen={resetModalOpen}
        onClose={() => setResetModalOpen(false)}
        title={`Resetar Senha: ${selectedUser?.name}`}
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setResetModalOpen(false)}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleResetPassword}
              disabled={resetting || resetTempPassword.length < 8}
            >
              {resetting ? 'Resetando...' : 'Definir Senha Temporária'}
            </button>
          </>
        }
      >
        <p style={{ fontSize: '0.88rem', color: 'var(--color-slate-600)', marginBottom: '14px' }}>
          Defina uma nova senha temporária para <strong>@{selectedUser?.username}</strong>. No próximo login, o usuário será forçado a definir uma nova senha. Todas as sessões ativas serão invalidadas imediatamente.
        </p>

        <div className="form-group">
          <label className="form-label">Nova Senha Temporária (mín. 8 caracteres) *</label>
          <input
            type="text"
            className="form-input"
            placeholder="Ex: TempPass@2026"
            value={resetTempPassword}
            onChange={(e) => setResetTempPassword(e.target.value)}
            required
            autoFocus
          />
        </div>
      </Modal>

      {/* Deactivate Technician with Open Tickets Warning Modal */}
      <Modal
        isOpen={deactivateModalOpen}
        onClose={() => setDeactivateModalOpen(false)}
        title="Aviso de Desativação de Técnico"
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setDeactivateModalOpen(false)}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => executeToggleActive(deactivatingUser, 0)}
            >
              Confirmar Desativação
            </button>
          </>
        }
      >
        <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', marginBottom: '16px' }}>
          <AlertTriangle size={24} color="var(--color-danger)" style={{ flexShrink: 0 }} />
          <div>
            <p style={{ fontSize: '0.92rem', fontWeight: 600, color: 'var(--color-slate-900)' }}>
              O técnico "{deactivatingUser?.name}" possui {pendingTickets.length} chamado(s) em aberto!
            </p>
            <p style={{ fontSize: '0.84rem', color: 'var(--color-slate-600)', marginTop: '4px' }}>
              Estes chamados <strong>NÃO</strong> serão reatribuídos automaticamente. Você deverá reatribuí-los manualmente para outros técnicos ou liberá-los para a fila geral.
            </p>
          </div>
        </div>

        {pendingTickets.length > 0 && (
          <div style={{ maxHeight: '200px', overflowY: 'auto', border: '1px solid var(--color-slate-200)', borderRadius: 'var(--radius-md)', padding: '10px' }}>
            <strong style={{ fontSize: '0.82rem', color: 'var(--color-slate-700)', display: 'block', marginBottom: '6px' }}>
              Chamados pendentes de reatribuição:
            </strong>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, fontSize: '0.84rem' }}>
              {pendingTickets.map((t) => (
                <li key={t.id} style={{ padding: '6px 0', borderBottom: '1px solid var(--color-slate-100)' }}>
                  <strong>#{t.id}</strong>: {t.title} ({t.status})
                </li>
              ))}
            </ul>
          </div>
        )}
      </Modal>
    </div>
  );
}