import React, { JSX } from 'react';
import { Entry, Period, Lang, Translations, MonthlyGroup } from '../types';
import { calcNet, rolling7CumOriginal, rolling7CumAdjusted, getWeekStart, parseD, addDays, getPeriodType, getWeekLimit } from '../utils';
import { Badge } from './Badge';

interface JournalTabProps {
  mode: 'original' | 'adjusted';
  lang: Lang;
  tl: Translations;
  dates: string[];
  entries: Record<string, Entry>;
  periods: Period[];
  wsd: number;
  threshold: number;
  monthlyGroups: Record<string, MonthlyGroup>;
  onUpdateEntry?: (ds: string, field: keyof Entry, val: string | number) => void;
  onClearAll?: () => void;
  onExportCSV?: () => void;
  onCopyFromOriginal?: () => void;
}

export const JournalTab: React.FC<JournalTabProps> = ({
  mode,
  lang,
  tl,
  dates,
  entries,
  periods,
  wsd,
  threshold,
  monthlyGroups,
  onUpdateEntry,
  onClearAll,
  onExportCSV,
  onCopyFromOriginal,
}) => {
  const isAdjusted = mode === 'adjusted';
  
  const getEntry = (ds: string): Entry => {
    return entries[ds] || { start: '', end: '', lunch: 0 };
  };

  const otBadge = (ot: number, net: number | null) => {
    if (net === null) return <Badge cls="b-none" txt="—" />;
    if (ot > 0) return <Badge cls="b-danger" txt={`+${ot.toFixed(1)}`} />;
    return <Badge cls="b-ok" txt="✓" />;
  };

  const ptBadge = (pt: 'vac' | 'sch' | null) => {
    if (!pt) return <span style={{ fontSize: '9px', color: 'var(--tx3)' }}>—</span>;
    return <Badge cls={pt === 'vac' ? 'b-vac' : 'b-sch'} txt={lang === 'ru' ? (pt === 'vac' ? 'Кан' : 'Уч') : (pt === 'vac' ? '休' : '学')} />;
  };

  const wlBadge = (cum7: number, net: number | null, wl: number | null) => {
    if (net === null) return <Badge cls="b-none" txt="—" />;
    if (wl === null) return <span style={{ fontSize: '9px', color: 'var(--tx3)' }}>—</span>;
    
    const left = wl - cum7;
    const over = cum7 - wl;
    const workedStr = cum7.toFixed(1);
    const limStr = wl;
    
    if (left <= 0) {
      return (
        <div style={{ lineHeight: 1.3 }}>
          <div style={{ fontSize: '9px', color: 'var(--tx3)' }}>{workedStr}/{limStr}</div>
          <Badge cls="b-danger" txt={`+${over.toFixed(1)}`} />
        </div>
      );
    }
    if (left < 4) {
      return (
        <div style={{ lineHeight: 1.3 }}>
          <div style={{ fontSize: '9px', color: 'var(--tx3)' }}>{workedStr}/{limStr}</div>
          <Badge cls="b-warn" txt={`${left.toFixed(1)}`} />
        </div>
      );
    }
    return (
      <div style={{ lineHeight: 1.3 }}>
        <div style={{ fontSize: '9px', color: 'var(--tx3)' }}>{workedStr}/{limStr}</div>
        <span style={{ color: 'var(--green)', fontSize: '9px', fontWeight: 600 }}>{left.toFixed(1)}</span>
      </div>
    );
  };

  if (!dates.length) {
    return (
      <div className="card">
        <div className="empty">{tl.setRange}</div>
      </div>
    );
  }

  // Calculate totals
  let totalDays = 0, totalNet = 0, totalOT = 0;
  dates.forEach(ds => {
    const e = getEntry(ds);
    let net: number | null = null;
    
    if (isAdjusted) {
      const adjStart = e.adjustedStart || e.start;
      const adjEnd = e.adjustedEnd || e.end;
      const adjLunch = e.adjustedLunch ?? e.lunch;
      net = calcNet(adjStart, adjEnd, adjLunch);
    } else {
      net = calcNet(e.start, e.end, e.lunch);
    }
    
    if (net !== null) {
      totalDays++;
      totalNet += net;
      totalOT += net > threshold ? net - threshold : 0;
    }
  });

  return (
    <>
      {/* Summary metrics */}
      <div className="grid4">
        <div className="metric">
          <div className="metric-lbl">{tl.sumDays}</div>
          <div className="metric-val mv-blue">{totalDays}</div>
        </div>
        <div className="metric">
          <div className="metric-lbl">{tl.sumNet}</div>
          <div className="metric-val">{totalNet.toFixed(1)}{tl.hrs}</div>
        </div>
        <div className="metric">
          <div className="metric-lbl">{tl.sumOT}</div>
          <div className={`metric-val ${totalOT > 0 ? 'mv-danger' : 'mv-ok'}`}>{totalOT.toFixed(1)}{tl.hrs}</div>
        </div>
        <div className="metric">
          <div className="metric-lbl">{tl.period}</div>
          <div style={{ fontSize: '11px', fontWeight: 500, color: 'var(--tx2)', marginTop: '3px' }}>
            {dates[0]?.slice(5)} ~ {dates[dates.length - 1]?.slice(5)}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="card">
        <div className="card-hd">
          <div className="card-title">
            <i className={isAdjusted ? 'ti ti-edit' : 'ti ti-eye'}></i>
            {isAdjusted ? tl.adjusted : tl.original}
          </div>
          {isAdjusted && onCopyFromOriginal && (
            <button className="btn-sec" onClick={onCopyFromOriginal} style={{ fontSize: '11px', padding: '5px 10px' }}>
              <i className="ti ti-copy"></i>
              {tl.copyFromOriginal}
            </button>
          )}
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th style={{ minWidth: '60px' }}>日付</th>
                <th style={{ minWidth: '80px' }}>{tl.dStart}</th>
                <th style={{ minWidth: '80px' }}>{tl.dEnd}</th>
                <th style={{ minWidth: '50px' }}>{tl.dLunch}</th>
                <th style={{ minWidth: '60px' }}>{tl.dNet}</th>
                <th style={{ minWidth: '70px' }}>{lang === 'ru' ? 'Д.ОТ' : '日残業'}</th>
                <th style={{ minWidth: '100px' }}>{lang === 'ru' ? '7д ост' : '週残'}</th>
                <th style={{ minWidth: '60px' }}>{lang === 'ru' ? 'Период' : '期間'}</th>
              </tr>
            </thead>
            <tbody>
              {(() => {
                let lastWs = '';
                let lastMonth = '';
                const rows: JSX.Element[] = [];

                dates.forEach((ds, idx) => {
                  const ws = getWeekStart(ds, wsd);
                  const monthKey = ds.slice(0, 7);
                  const isLastDayOfMonth = idx === dates.length - 1 || dates[idx + 1]?.slice(0, 7) !== monthKey;

                  // Month summary at start of new month
                  if (monthKey !== lastMonth && lastMonth && monthlyGroups[lastMonth]) {
                    const mg = monthlyGroups[lastMonth];
                    rows.push(
                      <tr key={`month-sum-${lastMonth}`} style={{ background: 'var(--blue-bg)', borderTop: '2px solid var(--blue)' }}>
                        <td colSpan={2} style={{ fontWeight: 700, color: 'var(--blue-tx)', fontSize: '11px', padding: '8px 12px' }}>
                          {lang === 'ru' ? 'ИТОГО' : '月合計'} {lastMonth}
                        </td>
                        <td colSpan={2} style={{ fontWeight: 600, fontSize: '11px', color: 'var(--tx2)' }}>
                          {lang === 'ru' ? 'Дней' : '日数'}: {mg.days}
                        </td>
                        <td colSpan={2} style={{ fontWeight: 700, fontSize: '13px' }}>
                          {mg.net.toFixed(1)}{tl.hrs}
                        </td>
                        <td colSpan={2} style={{ fontWeight: 700, fontSize: '13px', color: mg.ot > 0 ? 'var(--red)' : 'var(--green)' }}>
                          {lang === 'ru' ? 'ОТ' : '残業'}: {mg.ot.toFixed(1)}{tl.hrs}
                        </td>
                      </tr>
                    );
                  }
                  lastMonth = monthKey;

                  // Week separator
                  if (ws !== lastWs) {
                    lastWs = ws;
                    const wsD = parseD(ws);
                    const weD = addDays(wsD, 6);
                    const wl = getWeekLimit(ds, periods);
                    rows.push(
                      <tr key={`week-${ws}`} className="week-sep">
                        <td colSpan={8}>
                          <i className="ti ti-calendar-week" style={{ fontSize: '10px', marginRight: '4px' }}></i>
                          {tl.wkOf} {wsD.getMonth() + 1}/{wsD.getDate()}({tl.days[wsD.getDay()]}) — {weD.getMonth() + 1}/{weD.getDate()}({tl.days[weD.getDay()]})
                          {wl ? ` · ${lang === 'ru' ? 'лимит' : '上限'} ${wl}${tl.hrs}` : ''}
                        </td>
                      </tr>
                    );
                  }

                  // Day row
                  const e = getEntry(ds);
                  const d = parseD(ds);
                  const dow = d.getDay();
                  
                  let net: number | null = null;
                  let startVal = '', endVal = '', lunchVal = 0;
                  
                  if (isAdjusted) {
                    startVal = e.adjustedStart || e.start;
                    endVal = e.adjustedEnd || e.end;
                    lunchVal = e.adjustedLunch ?? e.lunch;
                    net = calcNet(startVal, endVal, lunchVal);
                  } else {
                    startVal = e.start;
                    endVal = e.end;
                    lunchVal = e.lunch;
                    net = calcNet(startVal, endVal, lunchVal);
                  }
                  
                  const dailyOT = net !== null && net > threshold ? net - threshold : 0;
                  const wl = getWeekLimit(ds, periods);
                  const cum7 = isAdjusted ? rolling7CumAdjusted(ds, entries) : rolling7CumOriginal(ds, entries);
                  const pt = getPeriodType(ds, periods);
                  
                  const hasAdjusted = !!(e.adjustedStart || e.adjustedEnd || (e.adjustedLunch !== undefined && e.adjustedLunch !== e.lunch));

                  rows.push(
                    <tr key={ds} style={{ 
                      opacity: dow === 0 || dow === 6 ? 0.6 : 1,
                      background: isAdjusted && hasAdjusted ? 'var(--amber-bg)' : 'transparent'
                    }}>
                      <td>
                        <div style={{ fontWeight: 500, fontSize: '11px' }}>{d.getMonth() + 1}/{d.getDate()}</div>
                        <div style={{ fontSize: '9px', color: 'var(--tx3)' }}>{tl.days[dow]}</div>
                      </td>
                      <td>
                        {isAdjusted && onUpdateEntry ? (
                          <input
                            type="time"
                            value={startVal}
                            onChange={(ev) => onUpdateEntry(ds, 'adjustedStart', ev.target.value)}
                            style={{ width: '80px', fontSize: '11px', padding: '3px 5px', background: hasAdjusted ? 'var(--amber-bg)' : 'var(--surf)' }}
                          />
                        ) : (
                          <span style={{ fontSize: '11px' }}>{startVal || '—'}</span>
                        )}
                      </td>
                      <td>
                        {isAdjusted && onUpdateEntry ? (
                          <input
                            type="time"
                            value={endVal}
                            onChange={(ev) => onUpdateEntry(ds, 'adjustedEnd', ev.target.value)}
                            style={{ width: '80px', fontSize: '11px', padding: '3px 5px', background: hasAdjusted ? 'var(--amber-bg)' : 'var(--surf)' }}
                          />
                        ) : (
                          <span style={{ fontSize: '11px' }}>{endVal || '—'}</span>
                        )}
                      </td>
                      <td>
                        {isAdjusted && onUpdateEntry ? (
                          <input
                            className="num-inp"
                            type="number"
                            min="0"
                            max="8"
                            step="0.25"
                            value={lunchVal}
                            onChange={(ev) => onUpdateEntry(ds, 'adjustedLunch', parseFloat(ev.target.value))}
                            style={{ width: '50px', fontSize: '11px', padding: '3px 5px', background: hasAdjusted ? 'var(--amber-bg)' : 'var(--surf)' }}
                          />
                        ) : (
                          <span style={{ fontSize: '11px' }}>{lunchVal || 0}</span>
                        )}
                      </td>
                      <td style={{ fontWeight: 600, fontSize: '11px', color: net !== null && net > threshold ? 'var(--red)' : 'inherit' }}>
                        {net !== null ? net.toFixed(1) + tl.hrs : '—'}
                        {isAdjusted && hasAdjusted && (
                          <div style={{ fontSize: '8px', color: 'var(--amber)', fontWeight: 500, marginTop: '1px' }}>
                            {lang === 'ru' ? 'исп' : '修'}
                          </div>
                        )}
                      </td>
                      <td>{otBadge(dailyOT, net)}</td>
                      <td>{wlBadge(cum7, net, wl)}</td>
                      <td>{ptBadge(pt)}</td>
                    </tr>
                  );

                  // Month summary at end
                  if (isLastDayOfMonth && monthlyGroups[monthKey]) {
                    const mg = monthlyGroups[monthKey];
                    rows.push(
                      <tr key={`month-sum-end-${monthKey}`} style={{ background: 'var(--blue-bg)', borderTop: '2px solid var(--blue)' }}>
                        <td colSpan={2} style={{ fontWeight: 700, color: 'var(--blue-tx)', fontSize: '11px', padding: '8px 12px' }}>
                          {lang === 'ru' ? 'ИТОГО' : '月合計'} {monthKey}
                        </td>
                        <td colSpan={2} style={{ fontWeight: 600, fontSize: '11px', color: 'var(--tx2)' }}>
                          {lang === 'ru' ? 'Дней' : '日数'}: {mg.days}
                        </td>
                        <td colSpan={2} style={{ fontWeight: 700, fontSize: '13px' }}>
                          {mg.net.toFixed(1)}{tl.hrs}
                        </td>
                        <td colSpan={2} style={{ fontWeight: 700, fontSize: '13px', color: mg.ot > 0 ? 'var(--red)' : 'var(--green)' }}>
                          {lang === 'ru' ? 'ОТ' : '残業'}: {mg.ot.toFixed(1)}{tl.hrs}
                        </td>
                      </tr>
                    );
                  }
                });

                return rows;
              })()}
            </tbody>
            <tfoot style={{ borderTop: '1.5px solid var(--bdrm)' }}>
              <tr style={{ background: 'var(--surf2)' }}>
                <td colSpan={4} style={{ padding: '7px 12px', fontSize: '11px', fontWeight: 600, color: 'var(--tx2)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  {lang === 'ru' ? 'Итого дней' : '稼働日数合計'}
                </td>
                <td colSpan={4} style={{ padding: '7px 12px', fontSize: '14px', fontWeight: 700 }}>{totalDays}</td>
              </tr>
              <tr style={{ background: 'var(--surf2)' }}>
                <td colSpan={4} style={{ padding: '7px 12px', fontSize: '11px', fontWeight: 600, color: 'var(--tx2)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  {lang === 'ru' ? 'Итого чистых часов' : '実働時間合計'}
                </td>
                <td colSpan={4} style={{ padding: '7px 12px', fontSize: '14px', fontWeight: 700 }}>
                  {totalNet.toFixed(2)}{tl.hrs}
                </td>
              </tr>
              <tr style={{ background: 'var(--surf2)' }}>
                <td colSpan={4} style={{ padding: '7px 12px', fontSize: '11px', fontWeight: 600, color: 'var(--tx2)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  {lang === 'ru' ? 'Переработка (день)' : '日次残業合計'}
                </td>
                <td colSpan={4} style={{ padding: '7px 12px', fontSize: '14px', fontWeight: 700, color: totalOT > 0 ? 'var(--red)' : 'var(--tx)' }}>
                  {totalOT.toFixed(2)}{tl.hrs}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
        
        <div className="tfoot">
          {!isAdjusted && onClearAll && (
            <button className="btn-sec" onClick={onClearAll}>
              <i className="ti ti-eraser"></i>
              {tl.clear}
            </button>
          )}
          {onExportCSV && (
            <button className="btn-sec" onClick={onExportCSV} style={{ marginLeft: 'auto' }}>
              <i className="ti ti-download"></i>
              {lang === 'ru' ? 'CSV' : 'CSVダウンロード'}
            </button>
          )}
        </div>
        
        <div className="note">
          {tl.noteD}<br />
          {tl.noteW}<br />
          {lang === 'ru' ? '* 7д ост = скользящее окно 7 дней включая этот день' : '※ 週残 = 直近7日間（当日含む）の集計'}
        </div>
      </div>
    </>
  );
};