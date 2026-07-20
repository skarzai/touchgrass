/**
 * Temporary demo data seeder — ONLY runs when SEED_DEMO is true.
 * Used to stage the app for App Store screenshots.
 * REMOVE BEFORE SHIPPING.
 */

import {createMMKV} from 'react-native-mmkv';
import {Garden, type GardenStateData} from '../features/garden/gardenState';
import {Settings} from '../db/settingsRepository';
import {upsertUsage} from '../db/usageRepository';
import {getDB} from '../db/database';

const storage = createMMKV({id: 'touchgrass-settings'});
const SEED_FLAG_KEY = 'dev.demoSeeded.v28';

// Flip to true to seed, false to skip.
const SEED_DEMO = false;

function isoDaysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

export function runDemoSeedIfNeeded(): void {
  if (!SEED_DEMO) return;
  if (storage.getBoolean(SEED_FLAG_KEY)) return;

  // ─── Garden: thriving bloom, 14-day streak ──────────────────────────
  const garden: GardenStateData = {
    growthStage: 'bloom',
    healthScore: 0.87,
    gardenHealth: 'thriving',
    waterLevel: 0.95,
    sunlight: 0.85,
    totalDaysGrown: 18,
    lastWateredDate: new Date().toISOString().slice(0, 10),
    wateredToday: true,
    streakDays: 14,
    neglectStreak: 0,
  };
  Garden.save(garden);

  // ─── Settings ───────────────────────────────────────────────────────
  Settings.setOnboardingComplete(true);
  // Reset tutorial so it replays with the updated spotlight positions
  Settings.setTutorialCompleted(false);
  Settings.setDailyGoalMs(4 * 60 * 60 * 1000); // 4h goal
  Settings.setSproutlyName('Sprout');

  // Equip nice accessories
  Settings.setEquippedAccessory('hat', 'hat-crown');
  Settings.setEquippedAccessory('face', 'face-sunglasses');
  Settings.setEquippedAccessory('neck', 'neck-goldchain');
  Settings.setEquippedAccessory('effect', 'effect-sparkle');

  // ─── Unlock EVERY customizable ─────────────────────────────────────
  // Streak-gated items (up to 30-day): streakDays already = 14. Bump to 100
  // to cover all streak unlocks.
  const g = Garden.getState();
  Garden.save({...g, streakDays: 100});
  // Milestone counters (focus / exam sessions) — MMKV keys written directly
  // since there's no public setter.
  storage.set('milestones.focusSessions', 100);
  storage.set('milestones.examSessions', 100);
  // Pro tier — unlocks the pro-gated accessories.
  Settings.setPro(true);

  // ─── Usage data: last 30 days of realistic app usage ───────────────
  const apps = [
    {id: 'com.burbn.instagram', name: 'Instagram', category: 'Social', min: 25, max: 75},
    {id: 'com.zhiliaoapp.musically', name: 'TikTok', category: 'Social', min: 15, max: 55},
    {id: 'com.google.ios.youtube', name: 'YouTube', category: 'Entertainment', min: 20, max: 60},
    {id: 'com.atebits.Tweetie2', name: 'X', category: 'Social', min: 10, max: 35},
    {id: 'com.apple.MobileSMS', name: 'Messages', category: 'Communication', min: 15, max: 40},
    {id: 'com.google.Gmail', name: 'Gmail', category: 'Productivity', min: 8, max: 20},
    {id: 'com.apple.mobilesafari', name: 'Safari', category: 'Productivity', min: 12, max: 30},
    {id: 'com.spotify.client', name: 'Spotify', category: 'Entertainment', min: 15, max: 45},
    {id: 'com.hammerandchisel.discord', name: 'Discord', category: 'Social', min: 5, max: 25},
    {id: 'com.google.chrome.ios', name: 'Chrome', category: 'Productivity', min: 10, max: 25},
  ];

  // NOTE: Start at d=1 — skip TODAY. useBrainHealth recomputes live from
  // usage_daily today; writing a fake 3h of TikTok/Insta today crashes the
  // score to ~50% and breaks the "thriving" demo. Leaving today empty means
  // the live healthScore lands near 100%.
  for (let d = 1; d < 30; d++) {
    const dateStr = isoDaysAgo(d);
    for (const app of apps) {
      // Skip some randomly to simulate real behavior
      if (Math.random() < 0.15) continue;
      const minutes = Math.floor(app.min + Math.random() * (app.max - app.min));
      upsertUsage({
        date: dateStr,
        app_id: app.id,
        app_name: app.name,
        category: app.category,
        usage_ms: minutes * 60 * 1000,
        open_count: Math.floor(3 + Math.random() * 15),
      });
    }
  }

  // ─── brain_health: 14 prior days of ≥0.5 scores so computeStreak()=14 ─
  // useBrainHealth reads streak from this table (not from Garden state).
  const db = getDB();
  const goalMs = 4 * 60 * 60 * 1000;
  for (let d = 1; d <= 14; d++) {
    const dateStr = isoDaysAgo(d);
    const score = 0.75 + Math.random() * 0.2; // 0.75–0.95
    const usageMs = Math.floor((1.0 - score) * 2 * goalMs);
    db.executeSync(
      `INSERT INTO brain_health (date, health_score, total_usage_ms, goal_ms, streak_days)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(date) DO UPDATE SET
         health_score = excluded.health_score,
         total_usage_ms = excluded.total_usage_ms,
         streak_days = excluded.streak_days`,
      [dateStr, score, usageMs, goalMs, d],
    );
  }

  storage.set(SEED_FLAG_KEY, true);
  // eslint-disable-next-line no-console
  console.log('[demoSeed] seeded demo data');
}
