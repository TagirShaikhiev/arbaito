import React from 'react';
import { Entry, Period, Lang, Translations } from '../types';
import { calcNet, getWeekStart, parseD, addDays, getPeriodType, getWeekLimit } from '../utils';
import { Badge } from './Badge';

interface SummaryTabProps {
  lang: Lang;
  tl: Translations;
  dates: string[];
  entries: Record<string, Entry>;
  periods: Period[];
  wsd: number;
  threshold: number;
  rangeStart: string;
}

export const SummaryTab: React.FC<SummaryTabProps> = ({
  lang,
  tl,
  dates,
  entries,
  periods,
  wsd,
  threshold,
  rangeStart,
}) => {
  const getEntry = (ds: string): Entry => {
    return entries[ds] || { start: '', end: '', lunch: 0 };
  };

  // Calculate summaries
  let origDays = 0, origNet = 0, origOT = 0;
  let adjDays = 0, adjNet = 0, adjOT = 0;

  dates.forEach((ds) => {
    const e = getEntry(ds);
    
    // Original
    const nOrig = calcNet(e.start, e.end, e.lunch);
    if (nOrig !== null) {
      origDays++;
      origNet += nOrig;
      const ot = nOrig > threshold ? nOrig - threshold : 0;
      origOT += ot;
    }
    
    // Adjusted
    const adjStart = e.adjustedStart || e.start;
    const adjEnd = e.adjustedEnd || e.end;
    const adjLunch = e.adjustedLunch ?? e.lunch;
    const nAdj = calcNet(adjStart, adjEnd, adjLunch);
    if (nAdj !== null) {
      adjDays++;
      adjNet += nAdj;
      const ot = nAdj > threshold ? nAdj - threshold : 0;
      adjOT += ot;
    }
  });

  // Group by week
  interface WeekGroup {
    ws: string;
    origNet: number;
    adjNet: number;
    wl: number | null;
    pt: 'vac' | 'sch' | null;
  }
  
  const wGroups: Record<string, WeekGroup> = {};
  dates.forEach((ds) => {
    const ws = getWeekStart(ds, wsd);
    if (!wGroups[ws]) wGroups[ws] = { ws, origNet: 0, adjNet: 0, wl: null, pt: null };
    
    const e = getEntry(ds);
    const nOrig = calcNet(e.start, e.end, e.lunch);
    if (nOrig) wGroups[ws].origNet += nOrig;
    
    const adjStart = e.adjustedStart || e.start;
    const adjEnd = e.adjustedEnd || e.end;
    const adjLunch = e.adjustedLunch ?? e.lunch;
    const nAdj = calcNet(adjStart, adjEnd, adjLunch);
    if (nAdj) wGroups[ws].adjNet += nAdj;
    
    const wl = getWeekLimit(ds, periods);
    if (wl !== null) wGroups[ws].wl = wl;
    const pt = getPeriodType(ds, periods);
    if (pt) wGroups[ws].pt = pt;
  });

  const weeks = Object.values(wGroups).sort((a, b) => (a.ws > b.ws ? 1 : -1));

  return (
    <>
      {/* Monthly Summary */}
      <div className="card">
        <div className="card-hd">
          <div className="card-title">
            <i className="ti ti-chart-bar"></i>
            {tl.monthSum} · {rangeStart?.slice(0, 7) || '—'}
          </div>
        </div>
        <div className="card-bd">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '14px', marginBottom: '14px' }}>
            {/* Original stats */}
            <div style={{ padding: '12px', background: 'var(--surf2)', borderRadius: '8px' }}>
              <div style={{ fontSize: '10px', fontWeight: 600, color: 'var(--tx2)', marginBottom: '8px', textTransform: 'uppercase' }}>
                {tl.original}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                <div className="metric">
                  <div className="metric-lbl">{tl.sumDays}</div>
                  <div className="metric-val mv-blue">{origDays}</div>
                </div>
                <div className="metric">
                  <div className="metric-lbl">{tl.sumNet}</div>
                  <div className="metric-val">{origNet.toFixed(1)}{tl.hrs}</div>
                </div>
                <div className="metric">
                  <div className="metric-lbl">{tl.sumOT}</div>
                  <div className={`metric-val ${origOT > 0 ? 'mv-danger' : 'mv-ok'}`}>{origOT.toFixed(1)}{tl.hrs}</div>
                </div>
              </div>
            </div>

            {/* Adjusted stats */}
            <div style={{ padding: '12px', background: 'var(--amber-bg)', borderRadius: '8px' }}>
              <div style={{ fontSize: '10px', fontWeight: 600, color: 'var(--amber-tx)', marginBottom: '8px', textTransform: 'uppercase' }}>
                {tl.adjusted}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                <div className="metric">
                  <div className="metric-lbl">{tl.sumDays}</div>
                  <div className="metric-val mv-blue">{adjDays}</div>
                </div>
                <div className="metric">
                  <div className="metric-lbl">{tl.sumNet}</div>
                  <div className="metric-val">{adjNet.toFixed(1)}{tl.hrs}</div>
                </div>
                <div className="metric">
                  <div className="metric-lbl">{tl.sumOT}</div>
                  <div className={`metric-val ${adjOT > 0 ? 'mv-danger' : 'mv-ok'}`}>{adjOT.toFixed(1)}{tl.hrs}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Difference */}
          {Math.abs(origNet - adjNet) > 0.1 && (
            <div style={{ padding: '10px', background: origNet !== adjNet ? 'var(--red-bg)' : 'var(--green-bg)', borderRadius: '8px', marginTop: '10px' }}>
              <div style={{ fontSize: '11px', fontWeight: 600, color: origNet !== adjNet ? 'var(--red-tx)' : 'var(--green-tx)' }}>
                {tl.difference}: {(adjNet - origNet > 0 ? '+' : '')}{(adjNet - origNet).toFixed(1)}{tl.hrs}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Weekly breakdown */}
      <div className="card">
        <div className="card-hd">
          <div className="card-title">
            <i className="ti ti-calendar-stats"></i>
            {tl.byWeek}
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{tl.wkOf}</th>
                <th>{tl.wLimit}</th>
                <th>{tl.original}</th>
                <th>{tl.adjusted}</th>
                <th>{lang === 'ru' ? 'Превыш.' : '超過'}</th>
                <th>{tl.wLeft}</th>
              </tr>
            </thead>
            <tbody>
              {!weeks.length ? (
                <tr>
                  <td colSpan={6} style={{ padding: '20px', textAlign: 'center', color: 'var(--tx2)' }}>
                    {tl.noData}
                  </td>
                </tr>
              ) : (
                weeks.map((g) => {
                  const wsD = parseD(g.ws);
                  const weD = addDays(wsD, 6);
                  const adjOT = g.wl !== null ? Math.max(0, g.adjNet - g.wl) : 0;
                  const left = g.wl !== null ? g.wl - g.adjNet : null;

                  return (
                    <tr key={g.ws}>
                      <td style={{ fontWeight: 500, fontSize: '11px' }}>
                        {wsD.getMonth() + 1}/{wsD.getDate()} — {weD.getMonth() + 1}/{weD.getDate()}
                      </td>
                      <td>
                        {g.wl ? (
                          <Badge cls={g.pt === 'vac' ? 'b-vac' : 'b-sch'} txt={`${g.wl}${tl.hrs}`} />
                        ) : (
                          <span style={{ color: 'var(--tx3)', fontSize: '10px' }}>—</span>
                        )}
                      </td>
                      <td style={{ fontWeight: 600, fontSize: '11px' }}>{g.origNet.toFixed(1)}{tl.hrs}</td>
                      <td style={{ fontWeight: 600, fontSize: '11px', color: g.adjNet !== g.origNet ? 'var(--amber)' : 'inherit' }}>
                        {g.adjNet.toFixed(1)}{tl.hrs}
                      </td>
                      <td>
                        {adjOT > 0 ? (
                          <Badge cls="b-danger" txt={`+${adjOT.toFixed(1)}${tl.hrs}`} />
                        ) : (
                          <Badge cls="b-ok" txt="✓" />
                        )}
                      </td>
                      <td>
                        {left === null ? (
                          <span style={{ color: 'var(--tx3)', fontSize: '10px' }}>—</span>
                        ) : left < 0 ? (
                          <span style={{ color: 'var(--red)', fontWeight: 600, fontSize: '11px' }}>
                            {left.toFixed(1)}{tl.hrs}
                          </span>
                        ) : left < 4 ? (
                          <span style={{ color: 'var(--amber)', fontWeight: 500, fontSize: '11px' }}>
                            {left.toFixed(1)}{tl.hrs}
                          </span>
                        ) : (
                          <span style={{ color: 'var(--green)', fontSize: '11px' }}>
                            {left.toFixed(1)}{tl.hrs}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};