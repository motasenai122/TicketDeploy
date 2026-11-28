import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { 
  Ticket, 
  Inbox, 
  PlusCircle, 
  BarChart3, 
  Users, 
  LogOut, 
  Headphones 
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import NotificationBell from './NotificationBell';
import RoleBadge from './RoleBadge';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="app-container">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-brand">
          <Headphones size={24} />
          <span>HelpDesk Pro</span>
        </div>

        <nav className="sidebar-nav">
          <NavLink
            to="/tickets"
            end
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
          >
            <Ticket size={18} />
            <span>Meus Tickets</span>
          </NavLink>

          {(user?.role === 'admin' || user?.role === 'tecnico') && (
            <NavLink
              to="/tickets/new-queue"
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            >
              <Inbox size={18} />
              <span>Novos Tickets</span>
            </NavLink>
          )}

          <NavLink
            to="/tickets/create"
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
          >
            <PlusCircle size={18} />
            <span>Abrir Ticket</span>
          </NavLink>

          {user?.role === 'admin' && (
            <>
              <div style={{ margin: '14px 12px 6px', fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--color-slate-500)', fontWeight: 700 }}>
                Administração
              </div>
              <NavLink
                to="/reports"
                className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
              >
                <BarChart3 size={18} />
                <span>Relatórios</span>
              </NavLink>

              <NavLink
                to="/users"
                className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
              >
                <Users size={18} />
                <span>Gestão de Usuários</span>
              </NavLink>
            </>
          )}
        </nav>

        <div className="sidebar-footer">
          Sistema de Tickets v1.0.0
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="main-content">
        <header className="topbar">
          <div className="topbar-title">
            Painel de Atendimento
          </div>

          <div className="topbar-actions">
            <NotificationBell />

            <div className="user-profile">
              <span className="user-name">{user?.name}</span>
              <RoleBadge role={user?.role} />
            </div>

            <button
              onClick={logout}
              className="btn btn-secondary btn-sm"
              title="Encerrar Sessão"
              style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <LogOut size={16} />
              <span>Sair</span>
            </button>
          </div>
        </header>

        <main style={{ flex: 1 }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}