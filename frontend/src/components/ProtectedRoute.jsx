import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ allowedRoles }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ display: 'flex', height: '100vh', alignItems: 'center', justifyContent: 'center' }}>
        <p style={{ color: 'var(--color-slate-600)', fontWeight: 600 }}>Carregando sessão...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Force first-access password change
  if (user.must_change_password === 1) {
    return <Navigate to="/change-password" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="page-wrapper" style={{ textAlign: 'center', marginTop: '60px' }}>
        <div className="alert alert-danger" style={{ display: 'inline-flex' }}>
          Acesso negado: seu perfil não tem permissão para visualizar esta página.
        </div>
      </div>
    );
  }

  return <Outlet />;
}