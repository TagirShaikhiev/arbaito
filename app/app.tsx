import { useState, useMemo, useCallback, useEffect } from "react";

// ── i18n ──────────────────────────────────────────────────────────────────────
const T = {
  ru: {
    appTitle: "Учёт рабочего времени",
    appSub: "Арбайто · Расчёт часов и переработок",
    lang: "日本語",
    tabSettings: "Настройки",
    tabLog: "Журнал",
    tabSummary: "Итоги",
    periodRange: "Период",
    from: "С",
    to: "По",
    weekStart: "Начало недели",
    dailyThreshold: "Порог переработки (ч/день)",
    apply: "Применить",
    periods: "Учебные периоды",
    addVacation: "+ Каникулы (40 ч/нед)",
    addSchool: "+ Учёба (28 ч/нед)",
    vacation: "Каникулы",
    school: "Учёба",
    noLimit: "Нет лимита",
    days: ["Вс","Пн","Вт","Ср","Чт","Пт","Сб"],
    daysLong: ["Воскресенье","Понедельник","Вторник","Среда","Четверг","Пятница","Суббота"],
    colDate: "Дата",
    colStart: "Начало",
    colEnd: "Конец",
    colLunch: "Обед (ч)",
    colNet: "Чистое",
    colDailyOT: "Перераб/день",
    colWeekLeft: "Остаток/нед",
    colPeriod: "Период",
    clearTimes: "Сбросить время",
    sumDays: "Дней",
    sumTotal: "Всего часов",
    sumNet: "Чистых часов",
    sumDailyOT: "Перераб/день",
    sumWeekOT: "Перераб/нед",
    monthSummary: "Итоги месяца",
    week: "Неделя",
    weekOf: "Нед. с",
    limit: "Лимит",
    worked: "Отработано",
    overtime: "Переработка",
    remaining: "Остаток",
    ok: "Норма",
    over: "Превышение",
    notSet: "Не задано",
    statusOk: "В норме",
    statusWarn: "Осторожно",
    statusOver: "Превышение",
    noData: "Нет данных",
    setRange: "Задайте период во вкладке «Настройки»",
    noteDaily: "* Переработка/день = чистое время − порог",
    noteWeekly: "* Каникулы: до 40 ч/нед · Учёба: до 28 ч/нед",
    del: "Удалить",
    weekGroup: "Неделя",
    periodUnset: "Период не задан",
    hrs: "ч",
  },
  ja: {
    appTitle: "アルバイト勤怠管理",
    appSub: "労働時間・残業・週間上限の自動計算",
    lang: "Русский",
    tabSettings: "設定",
    tabLog: "勤務記録",
    tabSummary: "集計",
    periodRange: "表示期間",
    from: "開始",
    to: "終了",
    weekStart: "週の起算曜日",
    dailyThreshold: "日次残業閾値（時間）",
    apply: "適用",
    periods: "期間設定",
    addVacation: "+ 長期休暇を追加（40h/週）",
    addSchool: "+ 学期中を追加（28h/週）",
    vacation: "長期休暇",
    school: "学期中",
    noLimit: "設定なし",
    days: ["日","月","火","水","木","金","土"],
    daysLong: ["日曜日","月曜日","火曜日","水曜日","木曜日","金曜日","土曜日"],
    colDate: "日付",
    colStart: "出勤",
    colEnd: "退勤",
    colLunch: "休憩(h)",
    colNet: "実働",
    colDailyOT: "日次残業",
    colWeekLeft: "週残り",
    colPeriod: "期間",
    clearTimes: "時間をクリア",
    sumDays: "稼働日数",
    sumTotal: "総労働時間",
    sumNet: "実働時間",
    sumDailyOT: "日次残業計",
    sumWeekOT: "週次違反",
    monthSummary: "月次集計",
    week: "週",
    weekOf: "週",
    limit: "上限",
    worked: "実働",
    overtime: "超過",
    remaining: "残り",
    ok: "正常",
    over: "超過",
    notSet: "未設定",
    statusOk: "正常",
    statusWarn: "注意",
    statusOver: "超過",
    noData: "データなし",
    setRange: "「設定」タブで期間を設定してください",
    noteDaily: "※ 日次残業 = 実働 − 閾値",
    noteWeekly: "※ 長期休暇：週40時間 ／ 学期中：週28時間",
    del: "削除",
    weekGroup: "週",
    periodUnset: "期間未設定",
    hrs: "h",
  }
};

const WEEK_DAYS_OPTIONS_RU = ["Вс","Пн","Вт","Ср","Чт","Пт","Сб"];
const WEEK_DAYS_OPTIONS_JA = ["日","月","火","水","木","金","土"];

// ── Date utils ────────────────────────────────────────────────────────────────
function toStr(d) {
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
function parseD(s) {
  const [y,m,d] = s.split('-').map(Number);
  return new Date(y, m-1, d);
}
function addDays(d, n) {
  const r = new Date(d); r.setDate(r.getDate()+n); return r;
}
function eachDay(start, end) {
  const days = []; let cur = new Date(start);
  while (cur <= end) { days.push(toStr(cur)); cur = addDays(cur,1); }
  return days;
}
function getWeekStartStr(dateStr, wsd) {
  const d = parseD(dateStr);
  const diff = (d.getDay() - wsd + 7) % 7;
  return toStr(addDays(d, -diff));
}
function fmtDate(dateStr, lang) {
  const d = parseD(dateStr);
  const days = T[lang].days;
  return `${d.getMonth()+1}/${d.getDate()}（${days[d.getDay()]}）`;
}

// ── Calc ──────────────────────────────────────────────────────────────────────
function calcNet(start, end, lunch) {
  if (!start || !end) return null;
  const [sh,sm] = start.split(':').map(Number);
  const [eh,em] = end.split(':').map(Number);
  let mins = (eh*60+em)-(sh*60+sm);
  if (mins <= 0) mins += 1440;
  return Math.max(0, mins/60 - (parseFloat(lunch)||0));
}

// ── Colors / tokens ───────────────────────────────────────────────────────────
const C = {
  bg: "#f4f3ef",
  surface: "#ffffff",
  surface2: "#f0efe9",
  border: "rgba(0,0,0,0.08)",
  borderMd: "rgba(0,0,0,0.15)",
  text: "#1a1917",
  text2: "#6b6860",
  text3: "#a8a7a2",
  blue: "#1a5fa8",
  blueBg: "#e8f0fb",
  blueText: "#0d3d6e",
  green: "#2d6a1f",
  greenBg: "#ecf5e8",
  greenText: "#1a4011",
  red: "#b91c1c",
  redBg: "#fef2f2",
  redText: "#7f1d1d",
  amber: "#b45309",
  amberBg: "#fffbeb",
  amberText: "#78350f",
  purple: "#6d28d9",
  purpleBg: "#f5f3ff",
  purpleText: "#4c1d95",
};

const s = {
  app: { minHeight:"100vh", background:C.bg, fontFamily:"'Noto Sans JP', 'Noto Sans', sans-serif", fontSize:14, color:C.text, padding:"0 0 60px" },
  topBar: { background:C.surface, borderBottom:`0.5px solid ${C.border}`, padding:"14px 20px", display:"flex", alignItems:"center", justifyContent:"space-between", position:"sticky", top:0, zIndex:100, boxShadow:"0 1px 3px rgba(0,0,0,0.05)" },
  topTitle: { fontSize:16, fontWeight:700, letterSpacing:"-0.02em" },
  topSub: { fontSize:11, color:C.text2, marginTop:2 },
  langBtn: { padding:"5px 12px", borderRadius:6, border:`0.5px solid ${C.borderMd}`, background:"transparent", color:C.text2, fontSize:12, cursor:"pointer", fontFamily:"inherit" },
  tabs: { display:"flex", gap:2, padding:"0 20px", background:C.surface, borderBottom:`0.5px solid ${C.border}` },
  tab: (active) => ({ padding:"10px 16px", fontSize:13, fontWeight:active?600:400, color:active?C.blue:C.text2, borderBottom:active?`2px solid ${C.blue}`:"2px solid transparent", cursor:"pointer", background:"none", border:"none", borderBottom:active?`2px solid ${C.blue}`:"2px solid transparent", fontFamily:"inherit" }),
  container: { maxWidth:980, margin:"0 auto", padding:"20px 16px" },
  card: { background:C.surface, borderRadius:10, border:`0.5px solid ${C.border}`, boxShadow:"0 1px 3px rgba(0,0,0,0.05)", marginBottom:14, overflow:"hidden" },
  cardHeader: { padding:"12px 18px", borderBottom:`0.5px solid ${C.border}`, display:"flex", alignItems:"center", justifyContent:"space-between" },
  cardTitle: { fontSize:11, fontWeight:600, color:C.text2, textTransform:"uppercase", letterSpacing:"0.06em", display:"flex", alignItems:"center", gap:6 },
  cardBody: { padding:"16px 18px" },
  grid2: { display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 },
  grid3: { display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:12 },
  grid4: { display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:10, marginBottom:14 },
  field: { display:"flex", flexDirection:"column", gap:5 },
  label: { fontSize:11, fontWeight:600, color:C.text2, textTransform:"uppercase", letterSpacing:"0.05em" },
  input: { border:`0.5px solid ${C.borderMd}`, borderRadius:6, padding:"7px 10px", fontSize:13, background:C.surface, color:C.text, outline:"none", fontFamily:"inherit", width:"100%" },
  timeInput: { border:`0.5px solid ${C.borderMd}`, borderRadius:6, padding:"5px 8px", fontSize:13, background:C.surface, color:C.text, outline:"none", fontFamily:"inherit", width:"100%" },
  numInput: { border:`0.5px solid ${C.borderMd}`, borderRadius:6, padding:"5px 8px", fontSize:13, background:C.surface, color:C.text, outline:"none", fontFamily:"inherit", width:64, textAlign:"center" },
  select: { border:`0.5px solid ${C.borderMd}`, borderRadius:6, padding:"7px 10px", fontSize:13, background:C.surface, color:C.text, outline:"none", fontFamily:"inherit", width:"100%" },
  btnPrimary: { display:"inline-flex", alignItems:"center", gap:6, padding:"8px 16px", borderRadius:7, border:"none", background:C.blue, color:"#fff", fontSize:13, fontWeight:500, cursor:"pointer", fontFamily:"inherit" },
  btnSecondary: { display:"inline-flex", alignItems:"center", gap:6, padding:"7px 14px", borderRadius:7, border:`0.5px solid ${C.borderMd}`, background:C.surface, color:C.text2, fontSize:13, cursor:"pointer", fontFamily:"inherit" },
  btnDanger: { display:"inline-flex", alignItems:"center", gap:4, padding:"5px 10px", borderRadius:6, border:`0.5px solid ${C.borderMd}`, background:"transparent", color:C.text3, fontSize:12, cursor:"pointer", fontFamily:"inherit" },
  btnDashed: { display:"flex", alignItems:"center", justifyContent:"center", gap:6, padding:"9px 14px", borderRadius:7, border:`0.5px dashed ${C.borderMd}`, background:"transparent", color:C.text2, fontSize:13, cursor:"pointer", width:"100%", fontFamily:"inherit" },
  metric: (danger) => ({ background:C.surface, borderRadius:10, border:`0.5px solid ${C.border}`, padding:"14px 16px", boxShadow:"0 1px 3px rgba(0,0,0,0.04)" }),
  metricLabel: { fontSize:10, fontWeight:600, color:C.text2, textTransform:"uppercase", letterSpacing:"0.07em", marginBottom:4 },
  metricValue: (color) => ({ fontSize:22, fontWeight:700, color: color||C.text, letterSpacing:"-0.02em" }),
};

function Badge({ type, children }) {
  const styles = {
    ok: { background:C.greenBg, color:C.greenText },
    warn: { background:C.amberBg, color:C.amberText },
    danger: { background:C.redBg, color:C.redText },
    none: { background:C.surface2, color:C.text3 },
    vacation: { background:C.amberBg, color:C.amberText },
    school: { background:C.blueBg, color:C.blueText },
  };
  return (
    <span style={{ display:"inline-flex", alignItems:"center", gap:3, fontSize:11, fontWeight:600, padding:"3px 8px", borderRadius:4, whiteSpace:"nowrap", ...styles[type] }}>
      {children}
    </span>
  );
}

// ── Main App ──────────────────────────────────────────────────────────────────
export default function App() {
  const [lang, setLang] = useState("ru");
  const t = T[lang];
  const toggleLang = () => setLang(l => l==="ru"?"ja":"ru");

  const today = new Date();
  const firstOfMonth = toStr(new Date(today.getFullYear(), today.getMonth(), 1));
  const lastOfMonth = toStr(new Date(today.getFullYear(), today.getMonth()+1, 0));

  const [tab, setTab] = useState("log");
  const [rangeStart, setRangeStart] = useState(firstOfMonth);
  const [rangeEnd, setRangeEnd] = useState(lastOfMonth);
  const [pendingStart, setPendingStart] = useState(firstOfMonth);
  const [pendingEnd, setPendingEnd] = useState(lastOfMonth);
  const [weekStartDay, setWeekStartDay] = useState(1); // Monday
  const [dailyThreshold, setDailyThreshold] = useState(8);
  const [periods, setPeriods] = useState([]);
  const [pidCounter, setPidCounter] = useState(0);
  const [entries, setEntries] = useState({}); // {dateStr: {start,end,lunch}}

  // Generate rows from range
  const dates = useMemo(() => {
    if (!rangeStart || !rangeEnd || rangeStart > rangeEnd) return [];
    return eachDay(parseD(rangeStart), parseD(rangeEnd));
  }, [rangeStart, rangeEnd]);

  function applyRange() {
    if (pendingStart && pendingEnd && pendingStart <= pendingEnd) {
      setRangeStart(pendingStart);
      setRangeEnd(pendingEnd);
      setTab("log");
    }
  }

  function getPeriodType(dateStr) {
    for (const p of periods) {
      if (p.start && p.end && dateStr >= p.start && dateStr <= p.end) return p.type;
    }
    return null;
  }
  function getWeekLimit(dateStr) {
    const t = getPeriodType(dateStr);
    if (t === "vacation") return 40;
    if (t === "school") return 28;
    return null;
  }

  // Weekly cumulative up to dateStr (inclusive)
  const weekCumulative = useCallback((dateStr) => {
    const ws = getWeekStartStr(dateStr, weekStartDay);
    let cum = 0;
    for (const ds of dates) {
      if (ds < ws) continue;
      if (ds > dateStr) break;
      const e = entries[ds];
      const net = e ? calcNet(e.start, e.end, e.lunch) : null;
      if (net !== null) cum += net;
    }
    return cum;
  }, [dates, entries, weekStartDay]);

  // Derived rows
  const rows = useMemo(() => {
    return dates.map(ds => {
      const e = entries[ds] || { start:"", end:"", lunch:0 };
      const net = calcNet(e.start, e.end, e.lunch);
      const dailyOT = net !== null && net > dailyThreshold ? net - dailyThreshold : 0;
      const wl = getWeekLimit(ds);
      const cum = net !== null ? weekCumulative(ds) : null;
      const weekLeft = (wl !== null && cum !== null) ? wl - cum : null;
      const pt = getPeriodType(ds);
      return { ds, e, net, dailyOT, weekLeft, wl, pt, cum };
    });
  }, [dates, entries, dailyThreshold, weekStartDay, periods, weekCumulative]);

  // Summary metrics
  const summary = useMemo(() => {
    let days=0, total=0, net=0, dailyOT=0;
    rows.forEach(r => {
      if (r.net !== null) { days++; total += r.e ? (calcNet(r.e.start,r.e.end,0)||0) : 0; net += r.net; dailyOT += r.dailyOT; }
    });
    return { days, total, net, dailyOT };
  }, [rows]);

  // Group by week for summary tab
  const weekGroups = useMemo(() => {
    const groups = {};
    rows.forEach(r => {
      const ws = getWeekStartStr(r.ds, weekStartDay);
      if (!groups[ws]) groups[ws] = { ws, rows:[], wl: null };
      groups[ws].rows.push(r);
      if (r.wl !== null) groups[ws].wl = r.wl;
    });
    return Object.values(groups).sort((a,b) => a.ws > b.ws ? 1 : -1);
  }, [rows, weekStartDay]);

  function updateEntry(ds, field, val) {
    setEntries(prev => ({ ...prev, [ds]: { ...(prev[ds]||{start:"",end:"",lunch:0}), [field]: val } }));
  }
  function clearTimes() {
    setEntries({});
  }

  function addPeriod(type) {
    setPidCounter(c => c+1);
    setPeriods(p => [...p, { id: pidCounter+1, type, start:"", end:"" }]);
  }
  function deletePeriod(id) { setPeriods(p => p.filter(x => x.id !== id)); }
  function updatePeriod(id, field, val) { setPeriods(p => p.map(x => x.id===id ? {...x,[field]:val} : x)); }

  // Week separator grouping for log tab
  function renderLogRows() {
    let lastWs = null;
    const result = [];
    rows.forEach((r, i) => {
      const ws = getWeekStartStr(r.ds, weekStartDay);
      if (ws !== lastWs) {
        lastWs = ws;
        const wsD = parseD(ws);
        const weD = addDays(wsD, 6);
        const wl = r.wl;
        const wsCum = weekCumulative(r.ds); // will update per day
        result.push({ type:"week", ws, wsD, weD, wl, key:"w-"+ws });
      }
      result.push({ type:"row", ...r, key: r.ds });
    });
    return result;
  }

  const logItems = useMemo(() => renderLogRows(), [rows]);

  return (
    <div style={s.app}>
      {/* TOP BAR */}
      <div style={s.topBar}>
        <div>
          <div style={s.topTitle}>{t.appTitle}</div>
          <div style={s.topSub}>{t.appSub}</div>
        </div>
        <button style={s.langBtn} onClick={toggleLang}>{t.lang}</button>
      </div>

      {/* TABS */}
      <div style={s.tabs}>
        {["settings","log","summary"].map(k => (
          <button key={k} style={s.tab(tab===k)} onClick={() => setTab(k)}>
            {t["tab"+k.charAt(0).toUpperCase()+k.slice(1)]}
          </button>
        ))}
      </div>

      <div style={s.container}>

        {/* ── SETTINGS TAB ── */}
        {tab === "settings" && (
          <>
            <div style={s.card}>
              <div style={s.cardHeader}>
                <div style={s.cardTitle}>📅 {t.periodRange}</div>
              </div>
              <div style={s.cardBody}>
                <div style={{ ...s.grid3, marginBottom:14 }}>
                  <div style={s.field}>
                    <label style={s.label}>{t.from}</label>
                    <input type="date" style={s.input} value={pendingStart} onChange={e => setPendingStart(e.target.value)} />
                  </div>
                  <div style={s.field}>
                    <label style={s.label}>{t.to}</label>
                    <input type="date" style={s.input} value={pendingEnd} onChange={e => setPendingEnd(e.target.value)} />
                  </div>
                  <div style={s.field}>
                    <label style={s.label}>{t.weekStart}</label>
                    <select style={s.select} value={weekStartDay} onChange={e => setWeekStartDay(Number(e.target.value))}>
                      {(lang==="ru" ? WEEK_DAYS_OPTIONS_RU : WEEK_DAYS_OPTIONS_JA).map((d,i) => (
                        <option key={i} value={i}>{d}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div style={{ ...s.grid2, marginBottom:16 }}>
                  <div style={s.field}>
                    <label style={s.label}>{t.dailyThreshold}</label>
                    <input type="number" style={s.input} value={dailyThreshold} min={1} max={24} step={0.5}
                      onChange={e => setDailyThreshold(parseFloat(e.target.value)||8)} />
                  </div>
                </div>
                <button style={s.btnPrimary} onClick={applyRange}>✓ {t.apply}</button>
              </div>
            </div>

            <div style={s.card}>
              <div style={s.cardHeader}>
                <div style={s.cardTitle}>🎓 {t.periods}</div>
              </div>
              <div style={s.cardBody}>
                {periods.length === 0 && (
                  <div style={{ fontSize:12, color:C.text3, marginBottom:12 }}>
                    {lang==="ru" ? "Периоды не заданы" : "期間が未設定です"}
                  </div>
                )}
                {periods.map(p => (
                  <div key={p.id} style={{ display:"flex", alignItems:"center", gap:8, marginBottom:8, background:C.surface2, borderRadius:7, padding:"8px 12px", flexWrap:"wrap" }}>
                    <Badge type={p.type}>{t[p.type]}</Badge>
                    <input type="date" style={{ ...s.input, width:140 }} value={p.start} onChange={e => updatePeriod(p.id,"start",e.target.value)} />
                    <span style={{ color:C.text3 }}>—</span>
                    <input type="date" style={{ ...s.input, width:140 }} value={p.end} onChange={e => updatePeriod(p.id,"end",e.target.value)} />
                    <button style={s.btnDanger} onClick={() => deletePeriod(p.id)}>✕</button>
                  </div>
                ))}
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8, marginTop:8 }}>
                  <button style={s.btnDashed} onClick={() => addPeriod("vacation")}>☀ {t.addVacation}</button>
                  <button style={s.btnDashed} onClick={() => addPeriod("school")}>📚 {t.addSchool}</button>
                </div>
              </div>
            </div>
          </>
        )}

        {/* ── LOG TAB ── */}
        {tab === "log" && (
          <>
            {/* Summary row */}
            <div style={s.grid4}>
              {[
                { label: t.sumDays, value: summary.days, unit:"" },
                { label: t.sumNet, value: summary.net.toFixed(1), unit: t.hrs },
                { label: t.sumDailyOT, value: summary.dailyOT.toFixed(1), unit: t.hrs, color: summary.dailyOT>0?C.red:C.green },
              ].map((m,i) => (
                <div key={i} style={s.metric()}>
                  <div style={s.metricLabel}>{m.label}</div>
                  <div style={s.metricValue(m.color)}>{m.value}{m.unit}</div>
                </div>
              ))}
              <div style={s.metric()}>
                <div style={s.metricLabel}>{lang==="ru"?"Период":"期間"}</div>
                <div style={{ fontSize:12, fontWeight:500, color:C.text2, marginTop:4 }}>
                  {rangeStart && rangeEnd ? `${rangeStart.slice(5)} ~ ${rangeEnd.slice(5)}` : "—"}
                </div>
              </div>
            </div>

            {dates.length === 0 ? (
              <div style={s.card}>
                <div style={{ padding:32, textAlign:"center", color:C.text3, fontSize:13 }}>{t.setRange}</div>
              </div>
            ) : (
              <div style={s.card}>
                <div style={{ overflowX:"auto" }}>
                  <table style={{ width:"100%", borderCollapse:"collapse", fontSize:13 }}>
                    <thead>
                      <tr style={{ background:C.surface2 }}>
                        {[t.colDate, t.colStart, t.colEnd, t.colLunch, t.colNet, t.colDailyOT, t.colWeekLeft, t.colPeriod].map((h,i) => (
                          <th key={i} style={{ padding:"9px 12px", textAlign:"left", fontSize:10, fontWeight:600, color:C.text2, borderBottom:`0.5px solid ${C.border}`, whiteSpace:"nowrap", textTransform:"uppercase", letterSpacing:"0.06em" }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {logItems.map(item => {
                        if (item.type === "week") {
                          const we = item.weD;
                          const limLabel = item.wl ? ` · ${lang==="ru"?"лимит":"上限"} ${item.wl}${t.hrs}` : "";
                          return (
                            <tr key={item.key} style={{ background:C.surface2 }}>
                              <td colSpan={8} style={{ padding:"5px 12px", fontSize:10, fontWeight:700, color:C.text2, textTransform:"uppercase", letterSpacing:"0.06em", borderBottom:`0.5px solid ${C.border}` }}>
                                {t.weekGroup} · {fmtDate(item.ws, lang)} — {(item.weD.getMonth()+1)}/{item.weD.getDate()}{limLabel}
                              </td>
                            </tr>
                          );
                        }
                        const { ds, e, net, dailyOT, weekLeft, wl, pt } = item;
                        const d = parseD(ds);
                        const dow = d.getDay();
                        const isWeekend = dow===0||dow===6;

                        // Weekly remaining badge
                        let wlBadge;
                        if (net===null || wl===null) wlBadge = <Badge type="none">—</Badge>;
                        else if (weekLeft <= 0) wlBadge = <Badge type="danger">{lang==="ru"?"Превышение":"超過"} {Math.abs(weekLeft).toFixed(1)}{t.hrs}</Badge>;
                        else if (weekLeft < 4) wlBadge = <Badge type="warn">{lang==="ru"?"Ост.":"残"} {weekLeft.toFixed(1)}{t.hrs}</Badge>;
                        else wlBadge = <span style={{ fontSize:12, color:C.green }}>{lang==="ru"?"Ост.":"残"} {weekLeft.toFixed(1)}{t.hrs}</span>;

                        return (
                          <tr key={ds} style={{ background: isWeekend ? "#fafaf7" : "transparent", borderBottom:`0.5px solid ${C.border}` }}>
                            <td style={{ padding:"7px 12px" }}>
                              <div style={{ fontWeight:500, fontSize:13, color: isWeekend?C.text3:C.text }}>{d.getMonth()+1}/{d.getDate()}</div>
                              <div style={{ fontSize:10, color:C.text3 }}>{t.days[dow]}</div>
                            </td>
                            <td style={{ padding:"7px 12px" }}>
                              <input type="time" style={s.timeInput} value={e.start||""} onChange={ev => updateEntry(ds,"start",ev.target.value)} />
                            </td>
                            <td style={{ padding:"7px 12px" }}>
                              <input type="time" style={s.timeInput} value={e.end||""} onChange={ev => updateEntry(ds,"end",ev.target.value)} />
                            </td>
                            <td style={{ padding:"7px 12px" }}>
                              <input type="number" style={s.numInput} value={e.lunch||0} min={0} max={8} step={0.25} onChange={ev => updateEntry(ds,"lunch",ev.target.value)} />
                            </td>
                            <td style={{ padding:"7px 12px", fontWeight:600, color: net!==null&&net>dailyThreshold?C.red:C.text }}>
                              {net !== null ? `${net.toFixed(2)}${t.hrs}` : "—"}
                            </td>
                            <td style={{ padding:"7px 12px" }}>
                              {net===null ? <Badge type="none">—</Badge>
                               : dailyOT>0 ? <Badge type="danger">+{dailyOT.toFixed(2)}{t.hrs}</Badge>
                               : <Badge type="ok">✓</Badge>}
                            </td>
                            <td style={{ padding:"7px 12px" }}>{wlBadge}</td>
                            <td style={{ padding:"7px 12px" }}>
                              {pt ? <Badge type={pt}>{t[pt]}</Badge> : <span style={{ fontSize:11, color:C.text3 }}>{t.periodUnset}</span>}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <div style={{ padding:"12px 16px", borderTop:`0.5px solid ${C.border}`, display:"flex", gap:8 }}>
                  <button style={s.btnSecondary} onClick={clearTimes}>✕ {t.clearTimes}</button>
                </div>
                <div style={{ padding:"8px 16px 12px", fontSize:11, color:C.text3, lineHeight:1.7 }}>
                  {t.noteDaily}<br/>{t.noteWeekly}
                </div>
              </div>
            )}
          </>
        )}

        {/* ── SUMMARY TAB ── */}
        {tab === "summary" && (
          <>
            <div style={{ ...s.card, marginBottom:14 }}>
              <div style={s.cardHeader}>
                <div style={s.cardTitle}>📊 {t.monthSummary} · {rangeStart?.slice(0,7)}</div>
              </div>
              <div style={s.cardBody}>
                <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:10, marginBottom:16 }}>
                  {[
                    { label: t.sumDays, val: summary.days, unit:"" },
                    { label: t.sumNet, val: summary.net.toFixed(1), unit: t.hrs },
                    { label: t.sumDailyOT, val: summary.dailyOT.toFixed(1), unit: t.hrs, danger: summary.dailyOT>0 },
                  ].map((m,i) => (
                    <div key={i} style={{ background:C.surface2, borderRadius:8, padding:"12px 14px" }}>
                      <div style={s.metricLabel}>{m.label}</div>
                      <div style={{ fontSize:20, fontWeight:700, color: m.danger?C.red:C.text }}>{m.val}{m.unit}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Weekly breakdown */}
            <div style={s.card}>
              <div style={s.cardHeader}>
                <div style={s.cardTitle}>📅 {lang==="ru"?"По неделям":"週別集計"}</div>
              </div>
              <div style={{ overflowX:"auto" }}>
                <table style={{ width:"100%", borderCollapse:"collapse", fontSize:13 }}>
                  <thead>
                    <tr style={{ background:C.surface2 }}>
                      {[t.weekOf, t.limit, t.worked, t.overtime, t.remaining].map((h,i) => (
                        <th key={i} style={{ padding:"9px 14px", textAlign:"left", fontSize:10, fontWeight:600, color:C.text2, borderBottom:`0.5px solid ${C.border}`, textTransform:"uppercase", letterSpacing:"0.06em" }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {weekGroups.map(g => {
                      const weekNet = g.rows.reduce((s,r) => s + (r.net||0), 0);
                      const wl = g.wl;
                      const weekOT = wl !== null ? Math.max(0, weekNet - wl) : 0;
                      const remain = wl !== null ? wl - weekNet : null;
                      const wsD = parseD(g.ws);
                      const weD = addDays(wsD, 6);
                      return (
                        <tr key={g.ws} style={{ borderBottom:`0.5px solid ${C.border}` }}>
                          <td style={{ padding:"10px 14px", fontWeight:500 }}>
                            {wsD.getMonth()+1}/{wsD.getDate()} — {weD.getMonth()+1}/{weD.getDate()}
                          </td>
                          <td style={{ padding:"10px 14px" }}>
                            {wl ? <Badge type={g.rows[0]?.pt||"none"}>{wl}{t.hrs}</Badge> : <span style={{ color:C.text3 }}>—</span>}
                          </td>
                          <td style={{ padding:"10px 14px", fontWeight:600 }}>{weekNet.toFixed(1)}{t.hrs}</td>
                          <td style={{ padding:"10px 14px" }}>
                            {weekOT > 0 ? <Badge type="danger">+{weekOT.toFixed(1)}{t.hrs}</Badge> : <Badge type="ok">—</Badge>}
                          </td>
                          <td style={{ padding:"10px 14px" }}>
                            {remain===null ? <span style={{ color:C.text3 }}>—</span>
                             : remain < 0 ? <span style={{ color:C.red, fontWeight:600 }}>{remain.toFixed(1)}{t.hrs}</span>
                             : remain < 4 ? <span style={{ color:C.amber, fontWeight:500 }}>{remain.toFixed(1)}{t.hrs}</span>
                             : <span style={{ color:C.green }}>{remain.toFixed(1)}{t.hrs}</span>}
                          </td>
                        </tr>
                      );
                    })}
                    {weekGroups.length === 0 && (
                      <tr>
                        <td colSpan={5} style={{ padding:24, textAlign:"center", color:C.text3, fontSize:13 }}>{t.noData}</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}