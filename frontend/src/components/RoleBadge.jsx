import React from 'react';

const ROLE_LABELS = {
  admin: 'Administrador',
  tecnico: 'Técnico',
  usuario: 'Usuário'
};

export default function RoleBadge({ role }) {
  const label = ROLE_LABELS[role] || role;
  return (
    <span className={`badge badge-role-${role}`}>
      {label}
    </span>
  );
}