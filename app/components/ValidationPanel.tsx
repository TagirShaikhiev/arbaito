import React from 'react';
import { Translations } from '../types';

interface ValidationPanelProps {
  hoursMatch: boolean;
  hoursDiff: number;
  limitsOk: boolean;
  origNet: number;
  adjNet: number;
  tl: Translations;
}

export const ValidationPanel: React.FC<ValidationPanelProps> = ({
  hoursMatch,
  hoursDiff,
  limitsOk,
  origNet,
  adjNet,
  tl,
}) => {
  return (
    <div className="validation-panel">
      <div className="metric">
        <div className="metric-lbl">{tl.validation} - {tl.totalHours}</div>
        <div className={`metric-val ${hoursMatch ? 'mv-ok' : 'mv-danger'}`}>
          {hoursMatch ? tl.hoursMatch : tl.hoursMismatch}
        </div>
        <div style={{ fontSize: '10px', color: 'var(--tx2)', marginTop: '4px' }}>
          {tl.original}: {origNet.toFixed(1)}{tl.hrs} | {tl.adjusted}: {adjNet.toFixed(1)}{tl.hrs}
          {!hoursMatch && (
            <div style={{ color: 'var(--red)', fontWeight: 600 }}>
              {tl.difference}: {hoursDiff > 0 ? '+' : ''}{hoursDiff.toFixed(1)}{tl.hrs}
            </div>
          )}
        </div>
      </div>

      <div className="metric">
        <div className="metric-lbl">{tl.validation} - {tl.wLimit}</div>
        <div className={`metric-val ${limitsOk ? 'mv-ok' : 'mv-danger'}`}>
          {limitsOk ? tl.limitsOk : tl.limitsExceeded}
        </div>
      </div>
    </div>
  );
};