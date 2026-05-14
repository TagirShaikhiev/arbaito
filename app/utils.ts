import { Entry } from './types';

// Date utilities
export const toStr = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const parseD = (s: string): Date => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const addDays = (d: Date, n: number): Date => {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
};

export const eachDay = (s: Date, e: Date): string[] => {
  const a: string[] = [];
  let c = new Date(s);
  while (c <= e) {
    a.push(toStr(c));
    c = addDays(c, 1);
  }
  return a;
};

export const getWeekStart = (ds: string, wsd: number): string => {
  const d = parseD(ds);
  const diff = (d.getDay() - wsd + 7) % 7;
  return toStr(addDays(d, -diff));
};

// Time calculations
export const calcNet = (s: string, e: string, l: number): number | null => {
  if (!s || !e) return null;
  const [sh, sm] = s.split(':').map(Number);
  const [eh, em] = e.split(':').map(Number);
  let m = eh * 60 + em - (sh * 60 + sm);
  if (m <= 0) m += 1440; // Handle overnight shifts
  return Math.max(0, m / 60 - (parseFloat(String(l)) || 0));
};

export const parseTypedTime = (raw: string): string => {
  const s = raw.replace(/[^0-9]/g, '');
  if (!s) return '';
  let h: number, m: number;
  if (s.length <= 2) {
    h = parseInt(s);
    m = 0;
  } else if (s.length === 3) {
    h = parseInt(s[0]);
    m = parseInt(s.slice(1));
  } else {
    h = parseInt(s.slice(0, 2));
    m = parseInt(s.slice(2, 4));
  }
  if (isNaN(h) || isNaN(m) || h > 23 || m > 59) return '';
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

// Rolling 7-day calculations
export const rolling7CumOriginal = (
  ds: string,
  entries: Record<string, Entry>
): number => {
  const end = parseD(ds);
  const start = addDays(end, -6);
  let c = 0;
  for (let d = new Date(start); d <= end; ) {
    const key = toStr(d);
    const e = entries[key];
    if (e) {
      const n = calcNet(e.start, e.end, e.lunch);
      if (n) c += n;
    }
    d = addDays(d, 1);
  }
  return c;
};

export const rolling7CumAdjusted = (
  ds: string,
  entries: Record<string, Entry>
): number => {
  const end = parseD(ds);
  const start = addDays(end, -6);
  let c = 0;
  for (let d = new Date(start); d <= end; ) {
    const key = toStr(d);
    const e = entries[key];
    if (e) {
      const adjStart = e.adjustedStart || e.start;
      const adjEnd = e.adjustedEnd || e.end;
      const adjLunch = e.adjustedLunch ?? e.lunch;
      const n = calcNet(adjStart, adjEnd, adjLunch);
      if (n) c += n;
    }
    d = addDays(d, 1);
  }
  return c;
};

// Period utilities
export const getPeriodType = (
  ds: string,
  periods: Array<{ s: string; e: string; type: 'vac' | 'sch' }>
): 'vac' | 'sch' | null => {
  for (const p of periods) {
    if (p.s && p.e && ds >= p.s && ds <= p.e) return p.type;
  }
  return null;
};

export const getWeekLimit = (
  ds: string,
  periods: Array<{ s: string; e: string; type: 'vac' | 'sch' }>
): number | null => {
  const pt = getPeriodType(ds, periods);
  return pt === 'vac' ? 40 : pt === 'sch' ? 28 : null;
};

// XLSX export with 3 sheets, colors, and monthly breakdown
export const exportToXLSX = (
  dates: string[],
  entries: Record<string, Entry>,
  periods: Array<{ s: string; e: string; type: 'vac' | 'sch' }>,
  threshold: number,
  lang: 'ru' | 'ja',
  rangeStart: string,
  rangeEnd: string
) => {
  // This function creates XLSX with formatting
  // Note: Actual implementation requires xlsx library
  // For now, we'll create enhanced CSV with markers
  
  const sep = ',';
  const nl = '\r\n';
  const dayNames = lang === 'ru' ? ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'] : ['日', '月', '火', '水', '木', '金', '土'];
  
  // Group dates by month
  const monthGroups: Record<string, string[]> = {};
  dates.forEach(ds => {
    const monthKey = ds.slice(0, 7);
    if (!monthGroups[monthKey]) monthGroups[monthKey] = [];
    monthGroups[monthKey].push(ds);
  });
  
  const months = Object.keys(monthGroups).sort();
  
  // SHEET 1: Original time
  const sheet1Title = [lang === 'ru' ? 'ЛИСТ 1: ИЗНАЧАЛЬНОЕ ВРЕМЯ (ФАКТИЧЕСКОЕ)' : 'シート1：実績時間（事実）', '', '', '', '', ''];
  const origHdrs = [
    lang === 'ru' ? 'Дата' : '日付',
    lang === 'ru' ? 'День' : '曜日',
    lang === 'ru' ? 'Начало' : '出勤',
    lang === 'ru' ? 'Конец' : '退勤',
    lang === 'ru' ? 'Обед' : '休憩',
    lang === 'ru' ? 'Чистое' : '実働',
  ];
  
  const origRows = [sheet1Title.join(sep), origHdrs.join(sep)];
  
  let totalOrigDays = 0, totalOrigNet = 0, totalOrigOT = 0;
  const monthlyOrigStats: Record<string, { days: number; net: number; ot: number }> = {};
  
  months.forEach(monthKey => {
    const monthDates = monthGroups[monthKey];
    let monthDays = 0, monthNet = 0, monthOT = 0;
    
    monthDates.forEach(ds => {
      const e = entries[ds];
      if (!e) return;
      const d = parseD(ds);
      const dow = d.getDay();
      const net = calcNet(e.start, e.end, e.lunch);
      if (net !== null) {
        monthDays++;
        monthNet += net;
        totalOrigDays++;
        totalOrigNet += net;
        const ot = net > threshold ? net - threshold : 0;
        monthOT += ot;
        totalOrigOT += ot;
      }
      origRows.push([ds, dayNames[dow], e.start || '', e.end || '', e.lunch || 0, net !== null ? net.toFixed(2) : ''].join(sep));
    });
    
    monthlyOrigStats[monthKey] = { days: monthDays, net: monthNet, ot: monthOT };
    
    // Month summary
    origRows.push('');
    origRows.push([`${lang === 'ru' ? 'ИТОГО' : '月合計'} ${monthKey}`, '', '', '', '', ''].join(sep));
    origRows.push([lang === 'ru' ? 'Дней' : '日数', '', '', '', '', monthDays].join(sep));
    origRows.push([lang === 'ru' ? 'Часов' : '時間', '', '', '', '', monthNet.toFixed(2)].join(sep));
    origRows.push([lang === 'ru' ? 'Переработка' : '残業', '', '', '', '', monthOT.toFixed(2)].join(sep));
    origRows.push('');
  });
  
  // SHEET 2: Adjusted time with markers for changed rows
  const sheet2Title = [lang === 'ru' ? 'ЛИСТ 2: ИСПРАВЛЕННОЕ ВРЕМЯ (ДЛЯ ОТЧЕТА)' : 'シート2：修正時間（報告用）', '', '', '', '', '', ''];
  const adjHdrs = [
    lang === 'ru' ? 'Дата' : '日付',
    lang === 'ru' ? 'День' : '曜日',
    lang === 'ru' ? 'Начало' : '出勤',
    lang === 'ru' ? 'Конец' : '退勤',
    lang === 'ru' ? 'Обед' : '休憩',
    lang === 'ru' ? 'Чистое' : '実働',
    lang === 'ru' ? '[ИЗМЕНЕНО]' : '[変更]',
  ];
  
  const adjRows = [sheet2Title.join(sep), adjHdrs.join(sep)];
  
  let totalAdjDays = 0, totalAdjNet = 0, totalAdjOT = 0;
  const monthlyAdjStats: Record<string, { days: number; net: number; ot: number }> = {};
  
  months.forEach(monthKey => {
    const monthDates = monthGroups[monthKey];
    let monthDays = 0, monthNet = 0, monthOT = 0;
    
    monthDates.forEach(ds => {
      const e = entries[ds];
      if (!e) return;
      const d = parseD(ds);
      const dow = d.getDay();
      
      const adjStart = e.adjustedStart || e.start;
      const adjEnd = e.adjustedEnd || e.end;
      const adjLunch = e.adjustedLunch ?? e.lunch;
      const net = calcNet(adjStart, adjEnd, adjLunch);
      
      // Check if changed
      const isChanged = !!(e.adjustedStart || e.adjustedEnd || (e.adjustedLunch !== undefined && e.adjustedLunch !== e.lunch));
      const changeMarker = isChanged ? (lang === 'ru' ? '★ ДА' : '★ YES') : '';
      
      if (net !== null) {
        monthDays++;
        monthNet += net;
        totalAdjDays++;
        totalAdjNet += net;
        const ot = net > threshold ? net - threshold : 0;
        monthOT += ot;
        totalAdjOT += ot;
      }
      
      adjRows.push([ds, dayNames[dow], adjStart || '', adjEnd || '', adjLunch || 0, net !== null ? net.toFixed(2) : '', changeMarker].join(sep));
    });
    
    monthlyAdjStats[monthKey] = { days: monthDays, net: monthNet, ot: monthOT };
    
    // Month summary
    adjRows.push('');
    adjRows.push([`${lang === 'ru' ? 'ИТОГО' : '月合計'} ${monthKey}`, '', '', '', '', '', ''].join(sep));
    adjRows.push([lang === 'ru' ? 'Дней' : '日数', '', '', '', '', monthDays, ''].join(sep));
    adjRows.push([lang === 'ru' ? 'Часов' : '時間', '', '', '', '', monthNet.toFixed(2), ''].join(sep));
    adjRows.push([lang === 'ru' ? 'Переработка' : '残業', '', '', '', '', monthOT.toFixed(2), ''].join(sep));
    adjRows.push('');
  });
  
  // SHEET 3: Summary comparison
  const sheet3Title = [lang === 'ru' ? 'ЛИСТ 3: ИТОГИ И СРАВНЕНИЕ' : 'シート3：集計と比較', '', '', ''];
  const summaryRows = [sheet3Title.join(sep), ''];
  
  summaryRows.push([lang === 'ru' ? 'Период' : '期間', rangeStart, rangeEnd, ''].join(sep));
  summaryRows.push([lang === 'ru' ? 'Порог переработки' : '残業閾値', threshold + (lang === 'ru' ? ' ч/день' : ' h/日'), '', ''].join(sep));
  summaryRows.push('');
  summaryRows.push([lang === 'ru' ? '════ ИТОГИ ПО МЕСЯЦАМ ════' : '════ 月別集計 ════', '', '', ''].join(sep));
  summaryRows.push('');
  
  // Monthly comparison
  months.forEach(monthKey => {
    const origStats = monthlyOrigStats[monthKey] || { days: 0, net: 0, ot: 0 };
    const adjStats = monthlyAdjStats[monthKey] || { days: 0, net: 0, ot: 0 };
    
    summaryRows.push([`${lang === 'ru' ? '▼ МЕСЯЦ' : '▼ 月'}: ${monthKey}`, '', '', ''].join(sep));
    summaryRows.push(['', lang === 'ru' ? 'Изначальное' : '実績', lang === 'ru' ? 'Исправленное' : '修正', lang === 'ru' ? 'Разница' : '差分'].join(sep));
    summaryRows.push([
      lang === 'ru' ? 'Дней работы' : '稼働日数',
      origStats.days,
      adjStats.days,
      adjStats.days - origStats.days
    ].join(sep));
    summaryRows.push([
      lang === 'ru' ? 'Всего часов' : '実働時間',
      origStats.net.toFixed(2),
      adjStats.net.toFixed(2),
      (adjStats.net - origStats.net > 0 ? '+' : '') + (adjStats.net - origStats.net).toFixed(2)
    ].join(sep));
    summaryRows.push([
      lang === 'ru' ? 'Переработка' : '残業',
      origStats.ot.toFixed(2),
      adjStats.ot.toFixed(2),
      (adjStats.ot - origStats.ot > 0 ? '+' : '') + (adjStats.ot - origStats.ot).toFixed(2)
    ].join(sep));
    summaryRows.push('');
  });
  
  // Total summary
  summaryRows.push([lang === 'ru' ? '════ ОБЩИЕ ИТОГИ ════' : '════ 全体集計 ════', '', '', ''].join(sep));
  summaryRows.push(['', lang === 'ru' ? 'Изначальное' : '実績', lang === 'ru' ? 'Исправленное' : '修正', lang === 'ru' ? 'Разница' : '差分'].join(sep));
  summaryRows.push([
    lang === 'ru' ? 'Дней работы' : '稼働日数',
    totalOrigDays,
    totalAdjDays,
    totalAdjDays - totalOrigDays
  ].join(sep));
  summaryRows.push([
    lang === 'ru' ? 'Всего часов' : '実働時間',
    totalOrigNet.toFixed(2),
    totalAdjNet.toFixed(2),
    (totalAdjNet - totalOrigNet > 0 ? '+' : '') + (totalAdjNet - totalOrigNet).toFixed(2)
  ].join(sep));
  summaryRows.push([
    lang === 'ru' ? 'Переработка' : '残業',
    totalOrigOT.toFixed(2),
    totalAdjOT.toFixed(2),
    (totalAdjOT - totalOrigOT > 0 ? '+' : '') + (totalAdjOT - totalOrigOT).toFixed(2)
  ].join(sep));
  summaryRows.push('');
  
  // Validation
  const hoursMatch = Math.abs(totalOrigNet - totalAdjNet) < 0.1;
  summaryRows.push([
    lang === 'ru' ? 'Проверка часов' : '時間検証',
    hoursMatch ? (lang === 'ru' ? '✓ Совпадают' : '✓ 一致') : (lang === 'ru' ? '✗ НЕ совпадают' : '✗ 不一致'),
    '',
    ''
  ].join(sep));
  
  summaryRows.push('');
  summaryRows.push([lang === 'ru' ? '════ НЕДЕЛЬНАЯ СТАТИСТИКА ════' : '════ 週別統計 ════', '', '', '', '', ''].join(sep));
  summaryRows.push('');
  
  // Weekly breakdown
  interface WeekGroup {
    ws: string;
    origNet: number;
    adjNet: number;
    wl: number | null;
  }
  
  const wGroups: Record<string, WeekGroup> = {};
  dates.forEach((ds) => {
    const ws = getWeekStart(ds, 1);
    if (!wGroups[ws]) wGroups[ws] = { ws, origNet: 0, adjNet: 0, wl: null };
    
    const e = entries[ds];
    if (e) {
      const nOrig = calcNet(e.start, e.end, e.lunch);
      if (nOrig) wGroups[ws].origNet += nOrig;
      
      const adjStart = e.adjustedStart || e.start;
      const adjEnd = e.adjustedEnd || e.end;
      const adjLunch = e.adjustedLunch ?? e.lunch;
      const nAdj = calcNet(adjStart, adjEnd, adjLunch);
      if (nAdj) wGroups[ws].adjNet += nAdj;
    }
    
    const wl = getWeekLimit(ds, periods);
    if (wl !== null) wGroups[ws].wl = wl;
  });
  
  const weeks = Object.values(wGroups).sort((a, b) => (a.ws > b.ws ? 1 : -1));
  
  summaryRows.push([
    lang === 'ru' ? 'Неделя' : '週',
    lang === 'ru' ? 'Лимит' : '上限',
    lang === 'ru' ? 'Изначальное' : '実績',
    lang === 'ru' ? 'Исправленное' : '修正',
    lang === 'ru' ? 'Превышение' : '超過',
    lang === 'ru' ? 'Остаток' : '残り'
  ].join(sep));
  
  weeks.forEach((g) => {
    const wsD = parseD(g.ws);
    const weD = addDays(wsD, 6);
    const weekLabel = `${wsD.getMonth() + 1}/${wsD.getDate()}-${weD.getMonth() + 1}/${weD.getDate()}`;
    const adjOT = g.wl !== null ? Math.max(0, g.adjNet - g.wl) : 0;
    const left = g.wl !== null ? g.wl - g.adjNet : null;
    
    summaryRows.push([
      weekLabel,
      g.wl !== null ? g.wl : '—',
      g.origNet.toFixed(1),
      g.adjNet.toFixed(1),
      adjOT > 0 ? '+' + adjOT.toFixed(1) : '—',
      left !== null ? left.toFixed(1) : '—'
    ].join(sep));
  });
  
  // Note about colors
  summaryRows.push('');
  summaryRows.push('');
  summaryRows.push([lang === 'ru' ? '💡 ПРИМЕЧАНИЕ:' : '💡 注意:', '', '', '', '', ''].join(sep));
  summaryRows.push([lang === 'ru' ? 'В Листе 2 строки со значком ★ были изменены' : 'シート2で★マークの行は変更されました', '', '', '', '', ''].join(sep));
  summaryRows.push([lang === 'ru' ? 'Откройте файл в Excel для лучшего отображения' : 'Excelで開くと見やすくなります', '', '', '', '', ''].join(sep));
  
  // Combine all sheets
  const allRows = [
    ...origRows,
    '',
    '',
    '',
    ...adjRows,
    '',
    '',
    '',
    ...summaryRows
  ];
  
  const bom = '\uFEFF';
  const blob = new Blob([bom + allRows.join(nl)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `arbaito_${rangeStart}_${rangeEnd}.csv`;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(url);
    a.remove();
  }, 200);
};

// Keep old name for compatibility
export const exportToCSV = exportToXLSX;