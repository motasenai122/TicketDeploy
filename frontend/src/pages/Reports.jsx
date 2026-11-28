import React, { useState, useEffect } from 'react';
import { 
  BarChart3, 
  Calendar, 
  Clock, 
  CheckCircle, 
  AlertTriangle, 
  Inbox, 
  FileText,
  Filter,
  RefreshCw
} from 'lucide-react';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';
import PriorityBadge from '../components/PriorityBadge';

export default function Reports() {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const fetchReport = async () => {
    try {
      setLoading(true);
      setError('');
      const params = {};
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const res = await api.get('/reports/summary', { params });
      setReport(res.data);
    } catch (err) {
      setError('Erro ao carregar dados do relatório.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, []);

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    fetchReport();
  };

  const handleClearFilter = () => {
    setStartDate('');
    setEndDate('');
    setTimeout(() => {
      // triggers fetch
      api.get('/reports/summary').then((res) => setReport(res.data));
    }, 0);
  };

  if (loading && !report) {
    return (
      <div className="page-wrapper" style={{ textAlign: 'center', padding: '60px' }}>
        <p style={{ color: 'var(--color-slate-500)' }}>Gerando relatório gerencial...</p>
      </div>
    );
  }

  const summary = report?.summary || {};

  return (
    <div className="page-wrapper">
      <div className="card-header" style={{ marginBottom: '24px' }}>
        <div>
          <h1 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <BarChart3 size={26} color="var(--color-primary)" />
            Relatório de Acompanhamento
          </h1>
          <p style={{ color: 'var(--color-slate-500)', fontSize: '0.88rem', marginTop: '4px' }}>
            Métricas de desempenho, distribuição de chamados e eficiência técnica
          </p>
        </div>

        <button onClick={fetchReport} className="btn btn-secondary btn-sm" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <RefreshCw size={14} /> Atualizar Métricas
        </button>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      {/* Date Filter Card */}
      <div className="card" style={{ padding: '16px 20px', marginBottom: '24px' }}>
        <form onSubmit={handleFilterSubmit} style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', alignItems: 'flex-end' }}>
          <div style={{ flex: '1 1 200px' }}>
            <label className="form-label" style={{ fontSize: '0.82rem', marginBottom: '4px' }}>
              Data Inicial
            </label>
            <input
              type="date"
              className="form-input"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              style={{ height: '38px', fontSize: '0.88rem' }}
            />
          </div>

          <div style={{ flex: '1 1 200px' }}>
            <label className="form-label" style={{ fontSize: '0.82rem', marginBottom: '4px' }}>
              Data Final
            </label>
            <input
              type="date"
              className="form-input"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              style={{ height: '38px', fontSize: '0.88rem' }}
            />
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            <button type="submit" className="btn btn-primary btn-sm" style={{ height: '38px' }}>
              <Filter size={14} /> Aplicar Filtro
            </button>
            {(startDate || endDate) && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ height: '38px' }}
                onClick={handleClearFilter}
              >
                Limpar
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Metric Cards Grid */}
      <div className="grid-4" style={{ marginBottom: '28px' }}>
        <div className="card" style={{ padding: '20px', marginBottom: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'var(--color-slate-500)', fontSize: '0.85rem', marginBottom: '8px' }}>
            <span>Total de Chamados</span>
            <FileText size={20} color="var(--color-primary)" />
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 700, color: 'var(--color-slate-900)' }}>
            {summary.totalTickets || 0}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--color-slate-400)', marginTop: '4px' }}>
            Registrados no período
          </div>
        </div>

        <div className="card" style={{ padding: '20px', marginBottom: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'var(--color-slate-500)', fontSize: '0.85rem', marginBottom: '8px' }}>
            <span>Chamados Concluídos</span>
            <CheckCircle size={20} color="var(--color-success)" />
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 700, color: 'var(--color-success)' }}>
            {summary.concludedTickets || 0}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--color-slate-400)', marginTop: '4px' }}>
            Soluções confirmadas
          </div>
        </div>

        <div className="card" style={{ padding: '20px', marginBottom: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'var(--color-slate-500)', fontSize: '0.85rem', marginBottom: '8px' }}>
            <span>Sem Responsável</span>
            <Inbox size={20} color="var(--color-warning)" />
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 700, color: 'var(--color-warning)' }}>
            {summary.unassignedTickets || 0}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--color-slate-400)', marginTop: '4px' }}>
            Aguardando atendimento
          </div>
        </div>

        <div className="card" style={{ padding: '20px', marginBottom: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'var(--color-slate-500)', fontSize: '0.85rem', marginBottom: '8px' }}>
            <span>Tempo Médio Solução</span>
            <Clock size={20} color="var(--color-info)" />
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 700, color: 'var(--color-slate-800)' }}>
            {summary.avgResolutionHours || 0} <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>horas</span>
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--color-slate-400)', marginTop: '4px' }}>
            Média de fechamento
          </div>
        </div>
      </div>

      {/* Tables Row: Status & Priority */}
      <div className="grid-2" style={{ marginBottom: '28px' }}>
        {/* By Status */}
        <div className="card" style={{ marginBottom: 0, padding: '20px' }}>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '16px', color: 'var(--color-slate-800)' }}>
            Chamados por Status
          </h3>
          <div className="table-responsive">
            <table className="table">
              <thead>
                <tr>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Total</th>
                  <th style={{ textAlign: 'right' }}>%</th>
                </tr>
              </thead>
              <tbody>
                {(report?.byStatus || []).map((s) => {
                  const pct = summary.totalTickets > 0 ? ((s.count / summary.totalTickets) * 100).toFixed(1) : 0;
                  return (
                    <tr key={s.status}>
                      <td>
                        <StatusBadge status={s.status} />
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 600 }}>{s.count}</td>
                      <td style={{ textAlign: 'right', color: 'var(--color-slate-500)', fontSize: '0.82rem' }}>
                        {pct}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* By Priority */}
        <div className="card" style={{ marginBottom: 0, padding: '20px' }}>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '16px', color: 'var(--color-slate-800)' }}>
            Chamados por Prioridade
          </h3>
          <div className="table-responsive">
            <table className="table">
              <thead>
                <tr>
                  <th>Prioridade</th>
                  <th style={{ textAlign: 'right' }}>Total</th>
                  <th style={{ textAlign: 'right' }}>%</th>
                </tr>
              </thead>
              <tbody>
                {(report?.byPriority || []).map((p) => {
                  const pct = summary.totalTickets > 0 ? ((p.count / summary.totalTickets) * 100).toFixed(1) : 0;
                  return (
                    <tr key={p.priority}>
                      <td>
                        <PriorityBadge priority={p.priority} />
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 600 }}>{p.count}</td>
                      <td style={{ textAlign: 'right', color: 'var(--color-slate-500)', fontSize: '0.82rem' }}>
                        {pct}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Performance by Technician */}
      <div className="card" style={{ marginBottom: '28px', padding: '20px' }}>
        <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '16px', color: 'var(--color-slate-800)' }}>
          Produtividade por Técnico
        </h3>
        <div className="table-responsive">
          <table className="table">
            <thead>
              <tr>
                <th>Técnico</th>
                <th>Usuário</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Total Atribuído</th>
                <th style={{ textAlign: 'right' }}>Em Atendimento</th>
                <th style={{ textAlign: 'right' }}>Concluídos</th>
              </tr>
            </thead>
            <tbody>
              {(report?.byTechnician || []).length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', color: 'var(--color-slate-400)', padding: '24px' }}>
                    Nenhum técnico cadastrado no sistema.
                  </td>
                </tr>
              ) : (
                report?.byTechnician.map((tech) => (
                  <tr key={tech.id}>
                    <td style={{ fontWeight: 600, color: 'var(--color-slate-800)' }}>{tech.name}</td>
                    <td style={{ color: 'var(--color-slate-500)', fontSize: '0.85rem' }}>@{tech.username}</td>
                    <td>
                      <span className={`badge ${tech.active ? 'badge-status-resolvido' : 'badge-status-concluido'}`}>
                        {tech.active ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right', fontWeight: 700 }}>{tech.totalAssigned}</td>
                    <td style={{ textAlign: 'right', color: 'var(--color-warning)', fontWeight: 600 }}>
                      {tech.inProgressCount}
                    </td>
                    <td style={{ textAlign: 'right', color: 'var(--color-success)', fontWeight: 600 }}>
                      {tech.concludedCount}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Distribution by Category */}
      <div className="card" style={{ padding: '20px' }}>
        <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '16px', color: 'var(--color-slate-800)' }}>
          Distribuição por Categoria
        </h3>
        <div className="table-responsive">
          <table className="table">
            <thead>
              <tr>
                <th>Categoria</th>
                <th style={{ textAlign: 'right', width: '120px' }}>Quantidade</th>
                <th style={{ width: '220px' }}>Proporção</th>
              </tr>
            </thead>
            <tbody>
              {(report?.byCategory || []).map((cat) => {
                const pct = summary.totalTickets > 0 ? (cat.count / summary.totalTickets) * 100 : 0;
                return (
                  <tr key={cat.category}>
                    <td style={{ fontWeight: 500 }}>{cat.category}</td>
                    <td style={{ textAlign: 'right', fontWeight: 600 }}>{cat.count}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div
                          style={{
                            flex: 1,
                            height: '8px',
                            backgroundColor: 'var(--color-slate-100)',
                            borderRadius: '4px',
                            overflow: 'hidden'
                          }}
                        >
                          <div
                            style={{
                              width: `${pct}%`,
                              height: '100%',
                              backgroundColor: 'var(--color-primary)',
                              borderRadius: '4px'
                            }}
                          ></div>
                        </div>
                        <span style={{ fontSize: '0.78rem', color: 'var(--color-slate-500)', width: '38px', textAlign: 'right' }}>
                          {pct.toFixed(0)}%
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}