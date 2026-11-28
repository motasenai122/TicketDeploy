import React from 'react';

const STATUS_LABELS = {
  aberto: 'Aberto',
  em_andamento: 'Em Andamento',
  aguardando_usuario: 'Aguardando Usuário',
  resolvido: 'Resolvido',
  concluido: 'Concluído'
};

export default function StatusBadge({ status }) {
  const label = STATUS_LABELS[status] || status;
  return (
    <span className={`badge badge-status-${status}`}>
      {label}
    </span>
  );
}