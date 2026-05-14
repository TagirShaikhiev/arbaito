import { Entry, Period } from './types';

export const INITIAL_ENTRIES: Record<string, Entry> = {
  // Март 2026
  '2026-03-20': { start: '09:53', end: '18:10', lunch: 1 },
  '2026-03-21': { start: '09:51', end: '18:11', lunch: 1 },
  '2026-03-24': { start: '10:12', end: '18:08', lunch: 1 },
  '2026-03-25': { start: '10:05', end: '18:06', lunch: 1 },
  '2026-03-26': { start: '10:00', end: '18:35', lunch: 1 },
  '2026-03-27': { start: '09:02', end: '16:59', lunch: 1 },
  '2026-03-30': { start: '09:05', end: '18:12', lunch: 1 },
  '2026-03-31': { start: '09:05', end: '17:56', lunch: 1 },
  
  // Апрель 2026
  '2026-04-01': { start: '09:05', end: '17:44', lunch: 1 },
  '2026-04-02': { start: '09:04', end: '18:01', lunch: 1 },
  '2026-04-03': { start: '09:05', end: '18:27', lunch: 1 },
  '2026-04-04': { start: '09:07', end: '16:02', lunch: 1 },
  '2026-04-06': { start: '07:34', end: '11:34', lunch: 0 },
  '2026-04-07': { start: '07:33', end: '11:05', lunch: 0 },
  '2026-04-08': { start: '08:13', end: '11:30', lunch: 0 },
  '2026-04-09': { start: '07:32', end: '11:34', lunch: 0 },
  '2026-04-10': { start: '07:35', end: '11:35', lunch: 0 },
  '2026-04-11': { start: '08:23', end: '19:07', lunch: 1 },
  '2026-04-13': { start: '07:17', end: '11:34', lunch: 0 },
  '2026-04-14': { start: '07:18', end: '11:20', lunch: 0 },
  '2026-04-15': { start: '07:17', end: '13:15', lunch: 0 },
  '2026-04-16': { start: '07:17', end: '11:34', lunch: 0 },
  '2026-04-17': { start: '07:37', end: '11:29', lunch: 0 },
  '2026-04-18': { start: '09:13', end: '17:58', lunch: 1 },
  '2026-04-20': { start: '07:27', end: '11:20', lunch: 0 },
  '2026-04-21': { start: '07:30', end: '11:30', lunch: 0 },
  '2026-04-22': { start: '07:34', end: '11:34', lunch: 0 },
  '2026-04-23': { start: '07:33', end: '11:33', lunch: 0 },
  '2026-04-24': { start: '07:33', end: '11:34', lunch: 0 },
  '2026-04-25': { start: '08:38', end: '16:13', lunch: 1 },
  '2026-04-27': { start: '07:35', end: '10:36', lunch: 0 },
  '2026-04-28': { start: '07:31', end: '11:34', lunch: 0 },
  '2026-04-29': { start: '08:35', end: '18:41', lunch: 1 },
  '2026-04-30': { start: '08:55', end: '15:13', lunch: 1 },
};

export const INITIAL_PERIODS: Period[] = [
  { id: 1, type: 'vac', s: '2026-03-20', e: '2026-04-05' },
  { id: 2, type: 'sch', s: '2026-04-06', e: '2026-04-30' },
];

export const DEFAULT_RANGE = {
  start: '2026-03-20',
  end: '2026-04-30',
};