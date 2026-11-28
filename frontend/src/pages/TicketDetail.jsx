import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, 
  Send, 
  User, 
  Clock, 
  AlertCircle, 
  CheckCircle, 
  Trash2, 
  UserCheck, 
  RefreshCw,
  MessageSquare
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';
import PriorityBadge from '../components/PriorityBadge';
import RoleBadge from '../components/RoleBadge';
import Modal from '../components/Modal';

export default function TicketDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Admin Reassign Modal State
  const [reassignModalOpen, setReassignModalOpen] = useState(false);
  const [technicians, setTechnicians] = useState([]);
  const [selectedTechId, setSelectedTechId] = useState('');
  const [reassignLoading, setReassignLoading] = useState(false);

  // Admin Delete Modal State
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Status update state
  const [adminStatusSelect, setAdminStatusSelect] = useState('');
  const [statusLoading, setStatusLoading] = useState(false);

  const fetchTicket = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get(`/tickets/${id}`);
      setTicket(res.data);
      setAdminStatusSelect(res.data.status);
    } catch (err) {
      if (err.response?.status === 403) {
        setError('Acesso negado: você não tem permissão para visualizar este chamado.');
      } else if (err.response?.status === 404) {
        setError('Chamado não encontrado.');
      } else {
        setError('Erro ao carregar detalhes do chamado.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTicket();
  }, [id]);

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;

    setSubmittingComment(true);
    setError('');

    try {
      const res = await api.post(`/tickets/${id}/comments`, { message: commentText.trim() });
      setTicket((prev) => ({
        ...prev,
        comments: [...prev.comments, res.data]
      }));
      setCommentText('');
    } catch (err) {
      setError(err.response?.data?.error || 'Erro ao enviar resposta.');
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleUpdateStatus = async (newStatus) => {
    setStatusLoading(true);
    setError('');
    setSuccessMsg('');

    try {
      const res = await api.patch(`/tickets/${id}/status`, { status: newStatus });
      setTicket((prev) => ({
        ...prev,
        status: res.data.status,
        closed_at: res.data.closed_at,
        updated_at: res.data.updated_at
      }));
      setAdminStatusSelect(res.data.status);
      setSuccessMsg(`Status alterado com sucesso para "${newStatus}".`);
      fetchTicket();
    } catch (err) {
      setError(err.response?.data?.error || 'Erro ao alterar o status do chamado.');
    } finally {
      setStatusLoading(false);
    }
  };

  const handleOpenReassignModal = async () => {
    try {
      const res = await api.get('/users');
      // Filter active technicians
      const activeTechs = (res.data || []).filter((u) => u.role === 'tecnico' && u.active === 1);
      setTechnicians(activeTechs);
      setSelectedTechId(ticket.assigned_to ? String(ticket.assigned_to) : '');
      setReassignModalOpen(true);
    } catch (err) {
      setError('Erro ao carregar técnicos disponíveis.');
    }
  };

  const handleReassignSubmit = async (e) => {
    e.preventDefault();
    setReassignLoading(true);
    setError('');
    setSuccessMsg('');

    try {
      const techIdVal = selectedTechId ? Number(selectedTechId) : null;
      await api.post(`/tickets/${id}/reassign`, { technician_id: techIdVal });
      setReassignModalOpen(false);
      setSuccessMsg(techIdVal ? 'Chamado reatribuído com sucesso!' : 'Chamado liberado para a fila geral!');
      fetchTicket();
    } catch (err) {
      setError(err.response?.data?.error || 'Erro ao reatribuir chamado.');
    } finally {
      setReassignLoading(false);
    }
  };

  const handleDeleteTicket = async () => {
    setDeleteLoading(true);
    setError('');

    try {
      await api.delete(`/tickets/${id}`);
      navigate('/tickets');
    } catch (err) {
      setError(err.response?.data?.error || 'Erro ao excluir chamado.');
      setDeleteLoading(false);
      setDeleteModalOpen(false);
    }
  };

  const handleAssumeTicket = async () => {
    try {
      await api.post(`/tickets/${id}/assume`);
      setSuccessMsg('Você assumiu este chamado!');
      fetchTicket();
    } catch (err) {
      setError(err.response?.data?.error || 'Não foi possível assumir o chamado.');
    }
  };

  if (loading) {
    return (
      <div className="page-wrapper" style={{ textAlign: 'center', padding: '60px' }}>
        <p style={{ color: 'var(--color-slate-500)' }}>Carregando dados do chamado #{id}...</p>
      </div>
    );
  }

  if (error && !ticket) {
    return (
      <div className="page-wrapper">
        <button onClick={() => navigate('/tickets')} className="btn btn-secondary btn-sm" style={{ marginBottom: '16px' }}>
          <ArrowLeft size={16} /> Voltar
        </button>
        <div className="alert alert-danger">{error}</div>
      </div>
    );
  }

  const isConcluded = ticket.status === 'concluido';
  const canComment = !isConcluded || user.role === 'admin';
  const isAssignedTech = user.role === 'tecnico' && ticket.assigned_to === user.id;
  const isUnassignedTech = user.role === 'tecnico' && !ticket.assigned_to;

  return (
    <div className="page-wrapper">
      {/* Back button and main actions */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <button
          onClick={() => navigate('/tickets')}
          className="btn btn-secondary btn-sm"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
        >
          <ArrowLeft size={16} /> Voltar para tickets
        </button>

        <div style={{ display: 'flex', gap: '10px' }}>
          {isUnassignedTech && (
            <button className="btn btn-primary btn-sm" onClick={handleAssumeTicket}>
              <UserCheck size={16} /> Assumir Este Chamado
            </button>
          )}

          {user.role === 'admin' && (
            <>
              <button className="btn btn-secondary btn-sm" onClick={handleOpenReassignModal}>
                <RefreshCw size={14} /> Reatribuir / Liberar
              </button>
              <button className="btn btn-danger btn-sm" onClick={() => setDeleteModalOpen(true)}>
                <Trash2 size={14} /> Excluir
              </button>
            </>
          )}
        </div>
      </div>

      {successMsg && (
        <div className="alert alert-success">
          <CheckCircle size={18} />
          <span>{successMsg}</span>
        </div>
      )}

      {error && (
        <div className="alert alert-danger">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* Ticket Details Card */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px', borderBottom: '1px solid var(--color-slate-200)', paddingBottom: '16px', marginBottom: '18px' }}>
          <div>
            <div style={{ fontSize: '0.85rem', color: 'var(--color-slate-500)', fontWeight: 600, marginBottom: '4px' }}>
              CHAMADO #{ticket.id}
            </div>
            <h1 style={{ fontSize: '1.45rem', fontWeight: 700, color: 'var(--color-slate-900)' }}>
              {ticket.title}
            </h1>
          </div>

          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <PriorityBadge priority={ticket.priority} />
            <StatusBadge status={ticket.status} />
          </div>
        </div>

        {/* Metadata Grid */}
        <div className="grid-3" style={{ fontSize: '0.88rem', marginBottom: '20px', backgroundColor: 'var(--color-slate-50)', padding: '16px', borderRadius: 'var(--radius-md)' }}>
          <div>
            <span style={{ color: 'var(--color-slate-500)', display: 'block', fontSize: '0.78rem' }}>Categoria</span>
            <strong style={{ color: 'var(--color-slate-800)' }}>{ticket.category}</strong>
          </div>
          <div>
            <span style={{ color: 'var(--color-slate-500)', display: 'block', fontSize: '0.78rem' }}>Solicitante</span>
            <strong style={{ color: 'var(--color-slate-800)' }}>{ticket.creator_name}</strong>
          </div>
          <div>
            <span style={{ color: 'var(--color-slate-500)', display: 'block', fontSize: '0.78rem' }}>Responsável Técnico</span>
            <strong style={{ color: 'var(--color-slate-800)' }}>
              {ticket.assigned_name ? ticket.assigned_name : 'Não atribuído (fila geral)'}
            </strong>
          </div>
          <div>
            <span style={{ color: 'var(--color-slate-500)', display: 'block', fontSize: '0.78rem' }}>Data de Abertura</span>
            <span>{new Date(ticket.created_at).toLocaleString('pt-BR')}</span>
          </div>
          <div>
            <span style={{ color: 'var(--color-slate-500)', display: 'block', fontSize: '0.78rem' }}>Última Atualização</span>
            <span>{new Date(ticket.updated_at).toLocaleString('pt-BR')}</span>
          </div>
          {ticket.closed_at && (
            <div>
              <span style={{ color: 'var(--color-slate-500)', display: 'block', fontSize: '0.78rem' }}>Data de Conclusão</span>
              <span style={{ color: 'var(--color-success)', fontWeight: 600 }}>
                {new Date(ticket.closed_at).toLocaleString('pt-BR')}
              </span>
            </div>
          )}
        </div>

        {/* Ticket Description */}
        <div>
          <h3 style={{ fontSize: '0.98rem', fontWeight: 700, color: 'var(--color-slate-800)', marginBottom: '8px' }}>
            Descrição do Problema
          </h3>
          <div style={{ whiteSpace: 'pre-wrap', color: 'var(--color-slate-700)', fontSize: '0.92rem', lineHeight: 1.6, padding: '16px', backgroundColor: 'var(--color-white)', border: '1px solid var(--color-slate-200)', borderRadius: 'var(--radius-md)' }}>
            {ticket.description}
          </div>
        </div>

        {/* Status Actions Bar */}
        {(isAssignedTech || user.role === 'admin') && (
          <div style={{ marginTop: '24px', paddingTop: '18px', borderTop: '1px solid var(--color-slate-200)' }}>
            <h4 style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--color-slate-700)', marginBottom: '10px' }}>
              Controle de Status do Chamado
            </h4>

            {isAssignedTech && (
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                <span style={{ fontSize: '0.82rem', color: 'var(--color-slate-500)' }}>Avançar para:</span>
                {ticket.status === 'aberto' && (
                  <button className="btn btn-secondary btn-sm" onClick={() => handleUpdateStatus('em_andamento')} disabled={statusLoading}>
                    Em Andamento
                  </button>
                )}
                {(ticket.status === 'aberto' || ticket.status === 'em_andamento') && (
                  <button className="btn btn-secondary btn-sm" onClick={() => handleUpdateStatus('aguardando_usuario')} disabled={statusLoading}>
                    Aguardando Usuário
                  </button>
                )}
                {(ticket.status === 'aberto' || ticket.status === 'em_andamento' || ticket.status === 'aguardando_usuario') && (
                  <button className="btn btn-secondary btn-sm" onClick={() => handleUpdateStatus('resolvido')} disabled={statusLoading}>
                    Resolvido
                  </button>
                )}
                {ticket.status !== 'concluido' && (
                  <button className="btn btn-success btn-sm" onClick={() => handleUpdateStatus('concluido')} disabled={statusLoading}>
                    Confirmar Conclusão
                  </button>
                )}
                {ticket.status === 'concluido' && (
                  <span style={{ color: 'var(--color-slate-500)', fontSize: '0.85rem' }}>
                    Chamado concluído. Técnicos não podem retroceder o status.
                  </span>
                )}
              </div>
            )}

            {user.role === 'admin' && (
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                <select
                  className="form-select"
                  style={{ width: '220px', height: '36px', fontSize: '0.85rem' }}
                  value={adminStatusSelect}
                  onChange={(e) => setAdminStatusSelect(e.target.value)}
                >
                  <option value="aberto">Aberto</option>
                  <option value="em_andamento">Em Andamento</option>
                  <option value="aguardando_usuario">Aguardando Usuário</option>
                  <option value="resolvido">Resolvido</option>
                  <option value="concluido">Concluído</option>
                </select>
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => handleUpdateStatus(adminStatusSelect)}
                  disabled={statusLoading || adminStatusSelect === ticket.status}
                >
                  {statusLoading ? 'Atualizando...' : 'Definir Status (Admin)'}
                </button>
                <span style={{ fontSize: '0.78rem', color: 'var(--color-slate-500)' }}>
                  (Admin pode avançar ou retroceder para qualquer status)
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Comments Section */}
      <div className="card">
        <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '20px' }}>
          <MessageSquare size={20} color="var(--color-primary)" />
          Histórico e Respostas ({ticket.comments?.length || 0})
        </h3>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '28px' }}>
          {ticket.comments?.length === 0 ? (
            <div style={{ color: 'var(--color-slate-400)', fontSize: '0.88rem', padding: '16px', textAlign: 'center', fontStyle: 'italic' }}>
              Nenhum comentário registrado ainda.
            </div>
          ) : (
            ticket.comments.map((comment) => (
              <div
                key={comment.id}
                style={{
                  padding: '14px 18px',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: comment.user_role === 'admin' ? 'var(--color-slate-50)' : 'var(--color-white)',
                  border: '1px solid var(--color-slate-200)',
                  boxShadow: 'var(--shadow-sm)'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <strong style={{ fontSize: '0.9rem', color: 'var(--color-slate-800)' }}>
                      {comment.user_name}
                    </strong>
                    <RoleBadge role={comment.user_role} />
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--color-slate-400)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Clock size={12} />
                    {new Date(comment.created_at).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}
                  </div>
                </div>
                <div style={{ fontSize: '0.9rem', color: 'var(--color-slate-700)', whiteSpace: 'pre-wrap', lineHeight: 1.5 }}>
                  {comment.message}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Comment Box */}
        {canComment ? (
          <form onSubmit={handleAddComment}>
            <div className="form-group" style={{ marginBottom: '12px' }}>
              <label className="form-label" htmlFor="commentText">
                Adicionar Resposta
              </label>
              <textarea
                id="commentText"
                className="form-textarea"
                style={{ minHeight: '90px' }}
                placeholder="Digite sua mensagem ou atualização..."
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                required
              ></textarea>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                disabled={submittingComment || !commentText.trim()}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                <Send size={14} />
                {submittingComment ? 'Enviando...' : 'Enviar Resposta'}
              </button>
            </div>
          </form>
        ) : (
          <div className="alert alert-warning" style={{ marginBottom: 0 }}>
            Chamado concluído. Novos comentários não são permitidos (exceto por administradores).
          </div>
        )}
      </div>

      {/* Admin Reassign Modal */}
      <Modal
        isOpen={reassignModalOpen}
        onClose={() => setReassignModalOpen(false)}
        title="Reatribuir / Liberar Chamado"
        footer={
          <>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setReassignModalOpen(false)}>
              Cancelar
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleReassignSubmit}
              disabled={reassignLoading}
            >
              {reassignLoading ? 'Salvando...' : 'Confirmar'}
            </button>
          </>
        }
      >
        <p style={{ fontSize: '0.88rem', color: 'var(--color-slate-600)', marginBottom: '16px' }}>
          Selecione o técnico para assumir este chamado ou deixe em branco para liberar à fila geral.
        </p>

        <div className="form-group">
          <label className="form-label">Técnico Responsável</label>
          <select
            className="form-select"
            value={selectedTechId}
            onChange={(e) => setSelectedTechId(e.target.value)}
          >
            <option value="">-- Liberar chamado (fila geral / sem responsável) --</option>
            {technicians.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} (@{t.username})
              </option>
            ))}
          </select>
          <div className="form-helper">
            Ao liberar o chamado, o status retornará para 'aberto' e todos os técnicos serão notificados.
          </div>
        </div>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Confirmar Exclusão do Chamado"
        footer={
          <>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setDeleteModalOpen(false)}>
              Cancelar
            </button>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={handleDeleteTicket}
              disabled={deleteLoading}
            >
              {deleteLoading ? 'Excluindo...' : 'Sim, Excluir Chamado'}
            </button>
          </>
        }
      >
        <p style={{ fontSize: '0.9rem', color: 'var(--color-slate-700)' }}>
          Tem certeza de que deseja excluir permanentemente o chamado <strong>#{ticket.id} - "{ticket.title}"</strong>?
        </p>
        <p style={{ fontSize: '0.85rem', color: 'var(--color-danger)', marginTop: '8px' }}>
          Atenção: todos os comentários e histórico associados serão removidos em cascata. Esta ação não pode ser desfeita.
        </p>
      </Modal>
    </div>
  );
}