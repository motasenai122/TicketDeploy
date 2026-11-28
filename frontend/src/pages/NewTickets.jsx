import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Inbox, CheckCircle, AlertCircle, Clock, Tag } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import PriorityBadge from '../components/PriorityBadge';
import StatusBadge from '../components/StatusBadge';

export default function NewTickets() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  const { user } = useAuth();
  const navigate = useNavigate();

  const fetchTickets = async () => {
    try {
      setLoading(true);
      const res = await api.get('/tickets/new');
      setTickets(res.data || []);
    } catch (err) {
      setError('Erro ao carregar a fila de novos chamados.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  const handleAssume = async (ticketId) => {
    setError(null);
    setMessage(null);
    setActionLoading(ticketId);

    try {
      await api.post(`/tickets/${ticketId}/assume`);
      setMessage('Chamado assumido com sucesso!');
      setTimeout(() => {
        navigate(`/tickets/${ticketId}`);
      }, 1000);
    } catch (err) {
      if (err.response?.status === 409) {
        setError('Este chamado já foi assumido por outro técnico!');
      } else {
        setError(err.response?.data?.error || 'Não foi possível assumir o chamado.');
      }
      fetchTickets();
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <div className="page-wrapper">
      <div className="card-header" style={{ marginBottom: '24px' }}>
        <div>
          <h1 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Inbox size={26} color="var(--color-primary)" />
            Fila de Novos Chamados
          </h1>
          <p style={{ color: 'var(--color-slate-500)', fontSize: '0.88rem', marginTop: '4px' }}>
            Chamados aguardando atendimento técnico ({tickets.length} disponíveis)
          </p>
        </div>

        <button onClick={fetchTickets} className="btn btn-secondary btn-sm">
          Atualizar Fila
        </button>
      </div>

      {message && (
        <div className="alert alert-success">
          <CheckCircle size={18} />
          <span>{message}</span>
        </div>
      )}

      {error && (
        <div className="alert alert-danger">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: '40px', textAlign: 'center', color: 'var(--color-slate-500)' }}>
            Carregando chamados...
          </div>
        ) : tickets.length === 0 ? (
          <div style={{ padding: '48px 24px', textAlign: 'center', color: 'var(--color-slate-400)' }}>
            <Inbox size={40} style={{ margin: '0 auto 12px', display: 'block', opacity: 0.5 }} />
            <h3 style={{ fontSize: '1.1rem', color: 'var(--color-slate-700)' }}>Fila zerada!</h3>
            <p style={{ fontSize: '0.88rem', marginTop: '4px' }}>Não há chamados sem responsável no momento.</p>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table">
              <thead>
                <tr>
                  <th style={{ width: '80px' }}>#ID</th>
                  <th>Título</th>
                  <th>Categoria</th>
                  <th>Solicitante</th>
                  <th>Prioridade</th>
                  <th>Abertura</th>
                  <th style={{ textAlign: 'right', width: '140px' }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {tickets.map((t) => (
                  <tr key={t.id}>
                    <td style={{ fontWeight: 700, color: 'var(--color-slate-700)' }}>#{t.id}</td>
                    <td>
                      <div
                        onClick={() => navigate(`/tickets/${t.id}`)}
                        style={{
                          fontWeight: 600,
                          cursor: 'pointer',
                          color: 'var(--color-primary)'
                        }}
                      >
                        {t.title}
                      </div>
                    </td>
                    <td>
                      <span style={{ fontSize: '0.82rem', color: 'var(--color-slate-600)' }}>
                        {t.category}
                      </span>
                    </td>
                    <td>
                      <span style={{ fontWeight: 500, fontSize: '0.88rem' }}>
                        {t.creator_name}
                      </span>
                    </td>
                    <td>
                      <PriorityBadge priority={t.priority} />
                    </td>
                    <td>
                      <span style={{ fontSize: '0.8rem', color: 'var(--color-slate-500)' }}>
                        {new Date(t.created_at).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      {user?.role === 'tecnico' ? (
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => handleAssume(t.id)}
                          disabled={actionLoading === t.id}
                        >
                          {actionLoading === t.id ? 'Assumindo...' : 'Assumir'}
                        </button>
                      ) : (
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => navigate(`/tickets/${t.id}`)}
                        >
                          Ver Detalhes
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}