'use client';

import { useState, useEffect } from 'react';
import { Entry, Period, Lang, MonthlyGroup } from './types';
import { TRANSLATIONS } from './constants';
import { INITIAL_ENTRIES, INITIAL_PERIODS, DEFAULT_RANGE } from './initialData';
import { eachDay, parseD, exportToCSV, calcNet } from './utils';
import './styles.css';
import { SettingsTab } from './components/Settingstab';
import { JournalTab } from './components/JournalTab';
import { ValidationPanel } from './components/ValidationPanel';
import { SummaryTab } from './components/Summarytab';

export default function ArbaitorTracker() {
  // State
  const [lang, setLang] = useState<Lang>('ru');
  const [tab, setTab] = useState(0);
  const [wsd, setWsd] = useState(1);
  const [threshold, setThreshold] = useState(8);
  const [periods, setPeriods] = useState<Period[]>(INITIAL_PERIODS);
  const [pid, setPid] = useState(2);
  const [entries, setEntries] = useState<Record<string, Entry>>(INITIAL_ENTRIES);

  const [rangeStart, setRangeStart] = useState(DEFAULT_RANGE.start);
  const [rangeEnd, setRangeEnd] = useState(DEFAULT_RANGE.end);
  const [pendS, setPendS] = useState(DEFAULT_RANGE.start);
  const [pendE, setPendE] = useState(DEFAULT_RANGE.end);

  const tl = TRANSLATIONS[lang];

  // Load from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('arbaito-tracker');
    if (saved) {
      try {
        const data = JSON.parse(saved);
        if (data.lang) setLang(data.lang);
        if (data.wsd !== undefined) setWsd(data.wsd);
        if (data.threshold) setThreshold(data.threshold);
        if (data.periods) setPeriods(data.periods);
        if (data.pid) setPid(data.pid);
        if (data.entries && Object.keys(data.entries).length > 0) {
          setEntries(data.entries);
        }
        if (data.rangeStart) {
          setRangeStart(data.rangeStart);
          setPendS(data.rangeStart);
        }
        if (data.rangeEnd) {
          setRangeEnd(data.rangeEnd);
          setPendE(data.rangeEnd);
        }
      } catch (e) {
        console.error('Failed to load', e);
      }
    }
  }, []);

  // Save to localStorage
  useEffect(() => {
    const data = { lang, wsd, threshold, periods, pid, entries, rangeStart, rangeEnd };
    localStorage.setItem('arbaito-tracker', JSON.stringify(data));
  }, [lang, wsd, threshold, periods, pid, entries, rangeStart, rangeEnd]);

  // Event handlers
  const applyRange = () => {
    if (pendS && pendE && pendS <= pendE) {
      setRangeStart(pendS);
      setRangeEnd(pendE);
      setTab(1);
    }
  };

  const addPeriod = (type: 'vac' | 'sch') => {
    setPeriods((prev) => [...prev, { id: pid + 1, type, s: '', e: '' }]);
    setPid((p) => p + 1);
  };

  const delPeriod = (id: number) => {
    setPeriods((prev) => prev.filter((p) => p.id !== id));
  };

  const updPeriod = (id: number, f: 's' | 'e', v: string) => {
    setPeriods((prev) => prev.map((p) => (p.id === id ? { ...p, [f]: v } : p)));
  };

  const resetAll = () => {
    if (confirm(lang === 'ru' ? 'Очистить все данные?' : '全データを削除しますか？')) {
      localStorage.removeItem('arbaito-tracker');
      window.location.reload();
    }
  };

  const updateEntry = (ds: string, field: keyof Entry, val: string | number) => {
    setEntries((prev) => ({
      ...prev,
      [ds]: { ...(prev[ds] || { start: '', end: '', lunch: 0 }), [field]: val },
    }));
  };

  const clearAllEntries = () => {
    if (confirm(lang === 'ru' ? 'Очистить все время?' : '全時間をクリア？')) {
      setEntries({});
    }
  };

  const copyFromOriginal = () => {
    if (confirm(lang === 'ru' ? 'Скопировать все данные из оригинала?' : '実績データをコピーしますか？')) {
      setEntries((prev) => {
        const updated = { ...prev };
        Object.keys(updated).forEach((ds) => {
          const e = updated[ds];
          updated[ds] = {
            ...e,
            adjustedStart: e.start,
            adjustedEnd: e.end,
            adjustedLunch: e.lunch,
          };
        });
        return updated;
      });
    }
  };

  const handleExportCSV = () => {
    exportToCSV(getDates(), entries, periods, threshold, lang, rangeStart, rangeEnd);
  };

  // Get dates
  const getDates = (): string[] => {
    if (!rangeStart || !rangeEnd || rangeStart > rangeEnd) return [];
    return eachDay(parseD(rangeStart), parseD(rangeEnd));
  };

  const dates = getDates();

  // Calculate summaries
  let origDays = 0, origNet = 0, origOT = 0;
  let adjDays = 0, adjNet = 0, adjOT = 0;

  const monthlyGroupsOrig: Record<string, MonthlyGroup> = {};
  const monthlyGroupsAdj: Record<string, MonthlyGroup> = {};

  dates.forEach((ds) => {
    const e = entries[ds] || { start: '', end: '', lunch: 0 };

    // Original
    const nOrig = calcNet(e.start, e.end, e.lunch);
    if (nOrig !== null) {
      origDays++;
      origNet += nOrig;
      const ot = nOrig > threshold ? nOrig - threshold : 0;
      origOT += ot;

      const monthKey = ds.slice(0, 7);
      if (!monthlyGroupsOrig[monthKey]) {
        monthlyGroupsOrig[monthKey] = { days: 0, net: 0, ot: 0 };
      }
      monthlyGroupsOrig[monthKey].days++;
      monthlyGroupsOrig[monthKey].net += nOrig;
      monthlyGroupsOrig[monthKey].ot += ot;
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

      const monthKey = ds.slice(0, 7);
      if (!monthlyGroupsAdj[monthKey]) {
        monthlyGroupsAdj[monthKey] = { days: 0, net: 0, ot: 0 };
      }
      monthlyGroupsAdj[monthKey].days++;
      monthlyGroupsAdj[monthKey].net += nAdj;
      monthlyGroupsAdj[monthKey].ot += ot;
    }
  });

  // Validation
  const hoursMatch = Math.abs(origNet - adjNet) < 0.1;
  const hoursDiff = adjNet - origNet;
  
  // Check limits (simplified - just check if any adjusted week exceeds)
  const limitsOk = true; // TODO: implement full check

  return (
    <div className="arbaito-tracker">
      <link
        rel="stylesheet"
        href="https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@latest/tabler-icons.min.css"
      />

      {/* Topbar */}
      <div className="topbar">
        <div>
          <h1>
            <i className="ti ti-clock-hour-4"></i>
            {tl.title}
          </h1>
          <div className="topsub">{tl.sub}</div>
        </div>
        <button className="lang-btn" onClick={() => setLang(lang === 'ru' ? 'ja' : 'ru')}>
          {tl.lang}
        </button>
      </div>

      {/* Tabs */}
      <div className="tabs">
        {tl.tabs.map((n, i) => (
          <button key={i} className={`tab-btn${tab === i ? ' active' : ''}`} onClick={() => setTab(i)}>
            {n}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="cont">
        {tab === 0 && (
          <SettingsTab
            lang={lang}
            tl={tl}
            pendS={pendS}
            pendE={pendE}
            wsd={wsd}
            threshold={threshold}
            periods={periods}
            setPendS={setPendS}
            setPendE={setPendE}
            setWsd={setWsd}
            setThreshold={setThreshold}
            applyRange={applyRange}
            addPeriod={addPeriod}
            updPeriod={updPeriod}
            delPeriod={delPeriod}
            resetAll={resetAll}
          />
        )}

        {tab === 1 && (
          <JournalTab
            mode="original"
            lang={lang}
            tl={tl}
            dates={dates}
            entries={entries}
            periods={periods}
            wsd={wsd}
            threshold={threshold}
            monthlyGroups={monthlyGroupsOrig}
            onClearAll={clearAllEntries}
            onExportCSV={handleExportCSV}
          />
        )}

        {tab === 2 && (
          <>
            <ValidationPanel
              hoursMatch={hoursMatch}
              hoursDiff={hoursDiff}
              limitsOk={limitsOk}
              origNet={origNet}
              adjNet={adjNet}
              tl={tl}
            />
            <JournalTab
              mode="adjusted"
              lang={lang}
              tl={tl}
              dates={dates}
              entries={entries}
              periods={periods}
              wsd={wsd}
              threshold={threshold}
              monthlyGroups={monthlyGroupsAdj}
              onUpdateEntry={updateEntry}
              onExportCSV={handleExportCSV}
              onCopyFromOriginal={copyFromOriginal}
            />
          </>
        )}

        {tab === 3 && (
          <SummaryTab
            lang={lang}
            tl={tl}
            dates={dates}
            entries={entries}
            periods={periods}
            wsd={wsd}
            threshold={threshold}
            rangeStart={rangeStart}
          />
        )}
      </div>
    </div>
  );
}