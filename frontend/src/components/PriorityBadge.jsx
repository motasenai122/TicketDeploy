import React from 'react';

const PRIORITY_LABELS = {
  baixa: 'Baixa',
  media: 'Média',
  alta: 'Alta'
};

export default function PriorityBadge({ priority }) {
  const label = PRIORITY_LABELS[priority] || priority;
  return (
    <span className={`badge badge-priority-${priority}`}>
      {label}
    </span>
  );
}