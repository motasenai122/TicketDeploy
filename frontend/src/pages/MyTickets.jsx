import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Ticket, Search, Filter, PlusCircle, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';
import PriorityBadge from '../components/PriorityBadge';

export default function MyTickets() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState('');

  const { user } = useAuth();
  const navigate = useNavigate();

  const fetchTickets = async () => {
    try {
      setLoading(true);
      const params = {};
      if (statusFilter) params.status = statusFilter;
      if (searchTerm.trim()) params.search = searchTerm.trim();

      const res = await api.get('/tickets/mine', { params });
      setTickets(res.data || []);
    } catch (err) {
      setError('Erro ao carregar a lista de chamados.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, [statusFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchTickets();
  };

  const getPageTitle = () => {
    if (user?.role === 'admin') return 'Todos os Chamados do Sistema';
    if (user?.role === 'tecnico') return 'Chamados Atribuídos a Mim';
    return 'Meus Chamados Registrados';
  };

  return (
    <div className="page-wrapper">
      <div className="card-header" style={{ marginBottom: '24px' }}>
        <div>
          <h1 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Ticket size={26} color="var(--color-primary)" />
            {getPageTitle()}
          </h1>
          <p style={{ color: 'var(--color-slate-500)', fontSize: '0.88rem', marginTop: '4px' }}>
            Gerencie e acompanhe o andamento dos chamados
          </p>
        </div>

        <button
          onClick={() => navigate('/tickets/create')}
          className="btn btn-primary btn-sm"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
        >
          <PlusCircle size={16} /> Abrir Novo Chamado
        </button>
      </div>

      {error && (
        <div className="alert alert-danger">
          <span>{error}</span>
        </div>
      )}

      {/* Filters Bar */}
      <div className="card" style={{ padding: '16px 20px', marginBottom: '20px' }}>
        <form onSubmit={handleSearchSubmit} style={{ display: 'flex', flexWrap: 'wrap', gap: '14px', alignItems: 'center' }}>
          <div style={{ flex: '1 1 280px', position: 'relative' }}>
            <Search
              size={18}
              style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--color-slate-400)'
              }}
            />
            <input
              type="text"
              className="form-input"
              style={{ paddingLeft: '38px', height: '40px' }}
              placeholder="Buscar chamado por título..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div style={{ flex: '0 0 200px' }}>
            <select
              className="form-select"
              style={{ height: '40px' }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">Todos os status</option>
              <option value="aberto">Aberto</option>
              <option value="em_andamento">Em Andamento</option>
              <option value="aguardando_usuario">Aguardando Usuário</option>
              <option value="resolvido">Resolvido</option>
              <option value="concluido">Concluído</option>
            </select>
          </div>

          <button type="submit" className="btn btn-secondary btn-sm" style={{ height: '40px' }}>
            Filtrar
          </button>
        </form>
      </div>

      {/* Tickets Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: '40px', textAlign: 'center', color: 'var(--color-slate-500)' }}>
            Carregando chamados...
          </div>
        ) : tickets.length === 0 ? (
          <div style={{ padding: '48px 24px', textAlign: 'center', color: 'var(--color-slate-400)' }}>
            <Ticket size={40} style={{ margin: '0 auto 12px', display: 'block', opacity: 0.5 }} />
            <h3 style={{ fontSize: '1.1rem', color: 'var(--color-slate-700)' }}>Nenhum chamado encontrado</h3>
            <p style={{ fontSize: '0.88rem', marginTop: '4px' }}>
              Tente alterar os filtros ou abra um novo chamado.
            </p>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table">
              <thead>
                <tr>
                  <th style={{ width: '80px' }}>#ID</th>
                  <th>Título</th>
                  <th>Categoria</th>
                  <th>Prioridade</th>
                  <th>Status</th>
                  {user?.role !== 'usuario' && <th>Solicitante</th>}
                  <th>Responsável</th>
                  <th>Data</th>
                  <th style={{ textAlign: 'right', width: '90px' }}>Ação</th>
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
                      <PriorityBadge priority={t.priority} />
                    </td>
                    <td>
                      <StatusBadge status={t.status} />
                    </td>
                    {user?.role !== 'usuario' && (
                      <td style={{ fontSize: '0.88rem' }}>{t.creator_name}</td>
                    )}
                    <td style={{ fontSize: '0.88rem' }}>
                      {t.assigned_name ? (
                        <span style={{ fontWeight: 500, color: 'var(--color-slate-800)' }}>
                          {t.assigned_name}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--color-slate-400)', fontStyle: 'italic' }}>
                          Não atribuído
                        </span>
                      )}
                    </td>
                    <td style={{ fontSize: '0.8rem', color: 'var(--color-slate-500)' }}>
                      {new Date(t.created_at).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        onClick={() => navigate(`/tickets/${t.id}`)}
                        className="btn btn-outline btn-sm"
                        style={{ padding: '4px 8px' }}
                        title="Ver detalhes"
                      >
                        <ArrowRight size={14} />
                      </button>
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