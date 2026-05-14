import React from 'react';
import { Period, Translations } from '../types';
import { Badge } from './Badge';

interface PeriodRowProps {
  period: Period;
  tl: Translations;
  onUpdate: (id: number, field: 's' | 'e', value: string) => void;
  onDelete: (id: number) => void;
}

export const PeriodRow: React.FC<PeriodRowProps> = ({ period, tl, onUpdate, onDelete }) => {
  return (
    <div className="period-row">
      <Badge cls={period.type === 'vac' ? 'b-vac' : 'b-sch'} txt={tl[period.type]} />
      <input
        type="date"
        value={period.s || ''}
        onChange={(e) => onUpdate(period.id, 's', e.target.value)}
      />
      <span style={{ color: 'var(--tx3)' }}>—</span>
      <input
        type="date"
        value={period.e || ''}
        onChange={(e) => onUpdate(period.id, 'e', e.target.value)}
      />
      <button className="btn-del" onClick={() => onDelete(period.id)}>
        <i className="ti ti-x"></i>
      </button>
    </div>
  );
};