import React from 'react';
import { Lang, Period, Translations } from '../types';
import { PeriodRow } from './PeriodRow';

interface SettingsTabProps {
  lang: Lang;
  tl: Translations;
  pendS: string;
  pendE: string;
  wsd: number;
  threshold: number;
  periods: Period[];
  setPendS: (v: string) => void;
  setPendE: (v: string) => void;
  setWsd: (v: number) => void;
  setThreshold: (v: number) => void;
  applyRange: () => void;
  addPeriod: (type: 'vac' | 'sch') => void;
  updPeriod: (id: number, field: 's' | 'e', value: string) => void;
  delPeriod: (id: number) => void;
  resetAll: () => void;
}

export const SettingsTab: React.FC<SettingsTabProps> = ({
  lang,
  tl,
  pendS,
  pendE,
  wsd,
  threshold,
  periods,
  setPendS,
  setPendE,
  setWsd,
  setThreshold,
  applyRange,
  addPeriod,
  updPeriod,
  delPeriod,
  resetAll,
}) => {
  const wdOpts = lang === 'ru' 
    ? ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'] 
    : ['日', '月', '火', '水', '木', '金', '土'];

  return (
    <>
      <div className="card">
        <div className="card-hd">
          <div className="card-title">
            <i className="ti ti-settings"></i>
            {lang === 'ru' ? 'Настройки' : '設定'}
          </div>
        </div>
        <div className="card-bd">
          <div className="grid3" style={{ marginBottom: '13px' }}>
            <div className="fld">
              <label>{tl.from}</label>
              <input type="date" value={pendS} onChange={(e) => setPendS(e.target.value)} />
            </div>
            <div className="fld">
              <label>{tl.to}</label>
              <input type="date" value={pendE} onChange={(e) => setPendE(e.target.value)} />
            </div>
            <div className="fld">
              <label>{tl.weekStart}</label>
              <select value={wsd} onChange={(e) => setWsd(+e.target.value)}>
                {wdOpts.map((d, i) => (
                  <option key={i} value={i}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid2" style={{ marginBottom: '14px' }}>
            <div className="fld">
              <label>{tl.threshold}</label>
              <input
                type="number"
                value={threshold}
                min="1"
                max="24"
                step="0.5"
                onChange={(e) => setThreshold(parseFloat(e.target.value) || 8)}
              />
            </div>
          </div>
          <button className="btn-pri" onClick={applyRange}>
            <i className="ti ti-check"></i>
            {tl.apply}
          </button>
          <button
            className="btn-sec"
            onClick={resetAll}
            style={{ marginLeft: '8px' }}
          >
            <i className="ti ti-refresh"></i>
            {lang === 'ru' ? 'Сбросить все' : 'リセット'}
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-hd">
          <div className="card-title">
            <i className="ti ti-school"></i>
            {tl.periods}
          </div>
        </div>
        <div className="card-bd">
          {!periods.length && (
            <div style={{ fontSize: '12px', color: 'var(--tx3)', marginBottom: '10px' }}>
              {lang === 'ru' ? 'Периоды не заданы' : '期間が未設定です'}
            </div>
          )}
          {periods.map((p) => (
            <PeriodRow key={p.id} period={p} tl={tl} onUpdate={updPeriod} onDelete={delPeriod} />
          ))}
          <div className="grid2" style={{ marginTop: '8px' }}>
            <button className="btn-dash" onClick={() => addPeriod('vac')}>
              <i className="ti ti-sun"></i>
              {tl.addVac}
            </button>
            <button className="btn-dash" onClick={() => addPeriod('sch')}>
              <i className="ti ti-book"></i>
              {tl.addSch}
            </button>
          </div>
        </div>
      </div>
    </>
  );
};