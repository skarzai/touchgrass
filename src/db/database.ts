import {open, type DB} from '@op-engineering/op-sqlite';

let db: DB | null = null;

const MIGRATIONS = [
  // Migration 1: Initial schema
  `CREATE TABLE IF NOT EXISTS usage_daily (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL,
    app_id TEXT NOT NULL,
    app_name TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'other',
    usage_ms INTEGER NOT NULL DEFAULT 0,
    open_count INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(date, app_id)
  );
  CREATE INDEX IF NOT EXISTS idx_usage_date ON usage_daily(date);
  CREATE INDEX IF NOT EXISTS idx_usage_app ON usage_daily(app_id);`,

  // Migration 2: App limits
  `CREATE TABLE IF NOT EXISTS app_limits (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    app_id TEXT NOT NULL UNIQUE,
    app_name TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'other',
    daily_limit_ms INTEGER NOT NULL,
    is_enabled INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );`,

  // Migration 3: Focus sessions
  `CREATE TABLE IF NOT EXISTS focus_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    start_time TEXT NOT NULL,
    end_time TEXT NOT NULL,
    blocked_apps TEXT NOT NULL DEFAULT '[]',
    status TEXT NOT NULL DEFAULT 'scheduled',
    actual_end TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );`,

  // Migration 4: Focus schedules
  `CREATE TABLE IF NOT EXISTS focus_schedules (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    start_hour INTEGER NOT NULL,
    start_minute INTEGER NOT NULL,
    end_hour INTEGER NOT NULL,
    end_minute INTEGER NOT NULL,
    days_of_week TEXT NOT NULL DEFAULT '[]',
    blocked_apps TEXT NOT NULL DEFAULT '[]',
    is_enabled INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );`,

  // Migration 5: Brain health
  `CREATE TABLE IF NOT EXISTS brain_health (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL UNIQUE,
    health_score REAL NOT NULL,
    total_usage_ms INTEGER NOT NULL,
    goal_ms INTEGER NOT NULL,
    streak_days INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );`,
];

export function getDB(): DB {
  if (!db) {
    db = open({name: 'touchgrass.db'});
    runMigrations();
  }
  return db;
}

export function clearAllTables() {
  const d = getDB();
  d.executeSync('DELETE FROM brain_health');
  d.executeSync('DELETE FROM usage_daily');
  d.executeSync('DELETE FROM focus_sessions');
  d.executeSync('DELETE FROM focus_schedules');
  d.executeSync('DELETE FROM app_limits');
}

function runMigrations() {
  if (!db) return;

  db.executeSync(
    'CREATE TABLE IF NOT EXISTS migrations (id INTEGER PRIMARY KEY, applied_at TEXT NOT NULL DEFAULT (datetime(\'now\')))',
  );

  const result = db.executeSync('SELECT MAX(id) as last_id FROM migrations');
  const lastId = (result.rows?.[0]?.last_id as number) ?? 0;

  for (let i = lastId; i < MIGRATIONS.length; i++) {
    const statements = MIGRATIONS[i].split(';').filter(s => s.trim());
    for (const stmt of statements) {
      db.executeSync(stmt);
    }
    db.executeSync('INSERT INTO migrations (id) VALUES (?)', [i + 1]);
  }
}
