/**
 * Format milliseconds to human-readable time string.
 * e.g., 3661000 -> "1h 1m"
 */
export function formatDuration(ms: number): string {
  const totalMinutes = Math.floor(ms / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours === 0) {
    return `${minutes}m`;
  }
  if (minutes === 0) {
    return `${hours}h`;
  }
  return `${hours}h ${minutes}m`;
}

/**
 * Format milliseconds to short stat display.
 * e.g., 7200000 -> "2h 0m"
 */
export function formatStatDuration(ms: number): {hours: number; minutes: number} {
  const totalMinutes = Math.floor(ms / 60000);
  return {
    hours: Math.floor(totalMinutes / 60),
    minutes: totalMinutes % 60,
  };
}

/**
 * Get today's date as ISO string (YYYY-MM-DD).
 */
export function todayISO(): string {
  return new Date().toISOString().split('T')[0];
}

/**
 * Get date N days ago as ISO string.
 */
export function daysAgoISO(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().split('T')[0];
}

/**
 * Convert hours and minutes to milliseconds.
 */
export function hmToMs(hours: number, minutes: number): number {
  return (hours * 60 + minutes) * 60 * 1000;
}

/**
 * Calculate progress as a fraction (0.0 to 1.0).
 */
export function progressFraction(current: number, goal: number): number {
  if (goal <= 0) return 0;
  return Math.min(current / goal, 1.0);
}
