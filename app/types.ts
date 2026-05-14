export interface Entry {
  start: string;
  end: string;
  lunch: number;
  adjustedStart?: string;
  adjustedEnd?: string;
  adjustedLunch?: number;
}

export interface Period {
  id: number;
  type: 'vac' | 'sch';
  s: string;
  e: string;
}

export type Lang = 'ru' | 'ja';

export interface Translations {
  title: string;
  sub: string;
  lang: string;
  tabs: string[];
  from: string;
  to: string;
  weekStart: string;
  threshold: string;
  apply: string;
  periods: string;
  addVac: string;
  addSch: string;
  vac: string;
  sch: string;
  days: string[];
  dStart: string;
  dEnd: string;
  dLunch: string;
  dNet: string;
  dDailyOT: string;
  dWeekLeft: string;
  dPeriod: string;
  sumDays: string;
  sumNet: string;
  sumOT: string;
  period: string;
  clear: string;
  setRange: string;
  week: string;
  wLimit: string;
  wWorked: string;
  wOT: string;
  wLeft: string;
  monthSum: string;
  byWeek: string;
  noData: string;
  periodUnset: string;
  noteD: string;
  noteW: string;
  hrs: string;
  ok: string;
  over: string;
  remain: string;
  wkOf: string;
  original: string;
  adjusted: string;
  totalHours: string;
  difference: string;
  copyFromOriginal: string;
  validation: string;
  hoursMatch: string;
  hoursMismatch: string;
  limitsOk: string;
  limitsExceeded: string;
}

export interface MonthlyGroup {
  days: number;
  net: number;
  ot: number;
}

export interface ValidationResult {
  hoursMatch: boolean;
  hoursDiff: number;
  limitsOk: boolean;
  origNet: number;
  adjNet: number;
}