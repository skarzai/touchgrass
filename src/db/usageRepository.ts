import {getDB} from './database';
import type {UsageDaily} from './models';

export function upsertUsage(record: Omit<UsageDaily, 'id' | 'created_at'>): void {
  const db = getDB();
  db.executeSync(
    `INSERT INTO usage_daily (date, app_id, app_name, category, usage_ms, open_count)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(date, app_id) DO UPDATE SET
       usage_ms = excluded.usage_ms,
       open_count = excluded.open_count,
       app_name = excluded.app_name`,
    [record.date, record.app_id, record.app_name, record.category, record.usage_ms, record.open_count],
  );
}

export function getUsageForDate(date: string): UsageDaily[] {
  const db = getDB();
  const result = db.executeSync(
    'SELECT * FROM usage_daily WHERE date = ? ORDER BY usage_ms DESC',
    [date],
  );
  return (result.rows ?? []) as unknown as UsageDaily[];
}

export function getUsageForDateRange(start: string, end: string): UsageDaily[] {
  const db = getDB();
  const result = db.executeSync(
    'SELECT * FROM usage_daily WHERE date >= ? AND date <= ? ORDER BY date DESC, usage_ms DESC',
    [start, end],
  );
  return (result.rows ?? []) as unknown as UsageDaily[];
}

export function getTotalUsageForDate(date: string): number {
  const db = getDB();
  const result = db.executeSync(
    'SELECT COALESCE(SUM(usage_ms), 0) as total FROM usage_daily WHERE date = ?',
    [date],
  );
  return (result.rows?.[0]?.total as number) ?? 0;
}

export function getTopAppsForDate(date: string, limit: number = 5): UsageDaily[] {
  const db = getDB();
  const result = db.executeSync(
    'SELECT * FROM usage_daily WHERE date = ? ORDER BY usage_ms DESC LIMIT ?',
    [date, limit],
  );
  return (result.rows ?? []) as unknown as UsageDaily[];
}

// ─── Analytics Queries ──────────────────────────────────────────────────────

/** Daily total screen time for a date range (for charting) */
export function getDailyTotals(start: string, end: string): {date: string; totalMs: number; pickups: number}[] {
  const db = getDB();
  const result = db.executeSync(
    `SELECT date, COALESCE(SUM(usage_ms), 0) as totalMs, COALESCE(SUM(open_count), 0) as pickups
     FROM usage_daily
     WHERE date >= ? AND date <= ?
     GROUP BY date
     ORDER BY date ASC`,
    [start, end],
  );
  return (result.rows ?? []) as unknown as {date: string; totalMs: number; pickups: number}[];
}

/** Top apps ranked by total usage across a date range */
export function getTopAppsForRange(start: string, end: string, limit: number = 8): {app_name: string; category: string; totalMs: number; totalPickups: number}[] {
  const db = getDB();
  const result = db.executeSync(
    `SELECT app_name, category,
            SUM(usage_ms) as totalMs,
            SUM(open_count) as totalPickups
     FROM usage_daily
     WHERE date >= ? AND date <= ?
     GROUP BY app_id
     ORDER BY totalMs DESC
     LIMIT ?`,
    [start, end, limit],
  );
  return (result.rows ?? []) as unknown as {app_name: string; category: string; totalMs: number; totalPickups: number}[];
}

/** Category breakdown for a date range */
export function getCategoryBreakdown(start: string, end: string): {category: string; totalMs: number}[] {
  const db = getDB();
  const result = db.executeSync(
    `SELECT category, SUM(usage_ms) as totalMs
     FROM usage_daily
     WHERE date >= ? AND date <= ?
     GROUP BY category
     ORDER BY totalMs DESC`,
    [start, end],
  );
  return (result.rows ?? []) as unknown as {category: string; totalMs: number}[];
}

/** Total pickups across a date range */
export function getTotalPickupsForRange(start: string, end: string): number {
  const db = getDB();
  const result = db.executeSync(
    `SELECT COALESCE(SUM(open_count), 0) as total
     FROM usage_daily
     WHERE date >= ? AND date <= ?`,
    [start, end],
  );
  return (result.rows?.[0]?.total as number) ?? 0;
}
