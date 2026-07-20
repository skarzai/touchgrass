import {getDB} from './database';
import type {AppLimit} from './models';

export function getAllLimits(): AppLimit[] {
  const db = getDB();
  const result = db.executeSync('SELECT * FROM app_limits ORDER BY app_name ASC');
  return (result.rows ?? []).map((row: any) => ({
    ...row,
    is_enabled: Boolean(row.is_enabled),
  })) as AppLimit[];
}

export function getEnabledLimits(): AppLimit[] {
  const db = getDB();
  const result = db.executeSync(
    'SELECT * FROM app_limits WHERE is_enabled = 1 ORDER BY app_name ASC',
  );
  return (result.rows ?? []).map((row: any) => ({
    ...row,
    is_enabled: true,
  })) as AppLimit[];
}

export function upsertLimit(limit: Omit<AppLimit, 'id' | 'created_at' | 'updated_at'>): void {
  const db = getDB();
  db.executeSync(
    `INSERT INTO app_limits (app_id, app_name, category, daily_limit_ms, is_enabled)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(app_id) DO UPDATE SET
       daily_limit_ms = excluded.daily_limit_ms,
       is_enabled = excluded.is_enabled,
       updated_at = datetime('now')`,
    [limit.app_id, limit.app_name, limit.category, limit.daily_limit_ms, limit.is_enabled ? 1 : 0],
  );
}

export function deleteLimit(appId: string): void {
  const db = getDB();
  db.executeSync('DELETE FROM app_limits WHERE app_id = ?', [appId]);
}

export function toggleLimit(appId: string, enabled: boolean): void {
  const db = getDB();
  db.executeSync(
    "UPDATE app_limits SET is_enabled = ?, updated_at = datetime('now') WHERE app_id = ?",
    [enabled ? 1 : 0, appId],
  );
}
