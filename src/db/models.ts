export interface UsageDaily {
  id: number;
  date: string; // ISO date YYYY-MM-DD
  app_id: string; // packageName (Android) or serialized token (iOS)
  app_name: string;
  category: string;
  usage_ms: number;
  open_count: number;
  created_at: string;
}

export interface AppLimit {
  id: number;
  app_id: string;
  app_name: string;
  category: string;
  daily_limit_ms: number; // 0 = fully blocked
  is_enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface FocusSession {
  id: number;
  name: string;
  start_time: string;
  end_time: string;
  blocked_apps: string; // JSON array
  status: 'scheduled' | 'active' | 'completed' | 'cancelled';
  actual_end: string | null;
  created_at: string;
}

export interface FocusSchedule {
  id: number;
  name: string;
  start_hour: number;
  start_minute: number;
  end_hour: number;
  end_minute: number;
  days_of_week: string; // JSON array
  blocked_apps: string; // JSON array
  is_enabled: boolean;
  created_at: string;
}

export interface BrainHealth {
  id: number;
  date: string; // unique ISO date
  health_score: number; // 0.0 to 1.0
  total_usage_ms: number;
  goal_ms: number;
  streak_days: number;
  created_at: string;
}

export type BrainState = 'healthy' | 'okay' | 'degraded' | 'rotted';

export function brainStateFromScore(score: number): BrainState {
  if (score >= 0.75) return 'healthy';
  if (score >= 0.5) return 'okay';
  if (score >= 0.25) return 'degraded';
  return 'rotted';
}
