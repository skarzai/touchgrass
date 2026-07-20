import {createMMKV} from 'react-native-mmkv';
import {todayISO} from '../../shared/utils/time';

const storage = createMMKV({id: 'touchgrass-settings'});

// Re-export so screens can subscribe to value-change events for keys
// the Garden module owns (e.g. HomeScreen listening for `garden.state`
// writes from GardenScreen's water/plant flow). Sharing a single MMKV
// instance per id means any write fires the listener — but we expose the
// instance explicitly rather than have callers re-create one.
export const gardenStorage = storage;
/** MMKV key the full garden state JSON lives under. */
export const GARDEN_STATE_KEY = 'garden.state';

// ─── Garden Growth Stages ───────────────────────────────────────────────────
export type GrowthStage = 'seed' | 'sprout' | 'sapling' | 'bloom' | 'tree';

export const GROWTH_STAGES: {stage: GrowthStage; label: string; emoji: string; daysNeeded: number}[] = [
  {stage: 'seed', label: 'Seed', emoji: '🌰', daysNeeded: 0},
  {stage: 'sprout', label: 'Sprout', emoji: '🌱', daysNeeded: 2},
  {stage: 'sapling', label: 'Sapling', emoji: '🌿', daysNeeded: 5},
  {stage: 'bloom', label: 'Bloom', emoji: '🌻', daysNeeded: 12},
  {stage: 'tree', label: 'Tree', emoji: '🌳', daysNeeded: 25},
];

// ─── Garden Health States ───────────────────────────────────────────────────
export type GardenHealth = 'thriving' | 'healthy' | 'parched' | 'wilting';

// ─── Vital thresholds ──────────────────────────────────────────────────────
// Both vitals must be above these minimums for a day to count as growth
const VITAL_MIN_WATER = 0.3;
const VITAL_MIN_SUNLIGHT = 0.4;

// If both vitals are above these, the day counts as 1.5x (bonus growth)
const VITAL_BONUS_WATER = 0.7;
const VITAL_BONUS_SUNLIGHT = 0.7;

// If ANY vital is below this for 3+ days, plant regresses a stage
const VITAL_CRITICAL = 0.15;
const NEGLECT_DAYS_TO_REGRESS = 3;

export interface GardenStateData {
  growthStage: GrowthStage;
  healthScore: number;        // 0.0 - 1.0 (mirrors brain health)
  gardenHealth: GardenHealth;
  waterLevel: number;         // 0.0 - 1.0 (depletes over day, refilled by watering)
  sunlight: number;           // 0.0 - 1.0 (based on time spent outdoors / off phone)
  totalDaysGrown: number;     // weighted growth points (good days = 1, thriving = 1.5)
  lastWateredDate: string;    // ISO date of last water
  wateredToday: boolean;
  streakDays: number;
  neglectStreak: number;      // consecutive days with a critical vital
}

// ─── Garden State Persistence ───────────────────────────────────────────────
export const Garden = {
  getState(): GardenStateData {
    const today = todayISO();
    const raw = storage.getString('garden.state');
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as GardenStateData;
        // Backfill neglectStreak for existing saves
        if (parsed.neglectStreak === undefined) {
          parsed.neglectStreak = 0;
        }
        // Day rollover — apply overnight decay EXACTLY once per day.
        // Previously this decay ran inside the `lastWateredDate !== today`
        // branch on every getState() call. Multiple HomeScreen renders
        // would compound the decay (0.5 → 0.2 → 0 in three calls), bottoming
        // out a brand-new user's water at 0% within seconds and flipping
        // gardenHealth to "wilting" while healthScore was still 100%.
        // We use a separate `garden.lastDecayDate` key so the decay is
        // gated on a true day-boundary crossing, not on water-or-not state.
        const lastDecay = storage.getString('garden.lastDecayDate');
        if (lastDecay !== today) {
          if (parsed.lastWateredDate !== today) {
            parsed.wateredToday = false;
            parsed.waterLevel = Math.max(0, parsed.waterLevel - 0.3);
          }
          storage.set('garden.lastDecayDate', today);
          storage.set('garden.state', JSON.stringify(parsed));
        }
        return parsed;
      } catch {
        // fall through to default
      }
    }
    // Fresh user — start with full vitals and a "watered today" stamp so
    // the very first HomeScreen render shows a happy thriving garden,
    // not a 0%-water wilting one. Without seeding lastWateredDate=today
    // and wateredToday=true, the day-rollover branch above would fire on
    // the next getState() call and immediately decay water by 0.3.
    storage.set('garden.lastDecayDate', today);
    return {
      growthStage: 'seed',
      healthScore: 1.0,
      gardenHealth: 'thriving',
      waterLevel: 1.0,
      sunlight: 1.0,
      totalDaysGrown: 0,
      lastWateredDate: today,
      wateredToday: true,
      streakDays: 0,
      neglectStreak: 0,
    };
  },

  save(state: GardenStateData): void {
    storage.set('garden.state', JSON.stringify(state));
  },

  // ── Water the garden ──────────────────────────────────────────────────
  water(): GardenStateData {
    const state = Garden.getState();
    // Watering fills up to at least 0.85 — feels like a real drink
    state.waterLevel = Math.max(0.85, Math.min(1.0, state.waterLevel + 0.5));
    state.wateredToday = true;
    state.lastWateredDate = todayISO();
    Garden.save(state);
    return state;
  },

  // ── Update garden from real usage data ────────────────────────────────
  updateFromUsage(
    healthScore: number,
    streakDays: number,
    _focusSessionsToday?: number,
  ): GardenStateData {
    const state = Garden.getState();

    // Health score from real screen time
    state.healthScore = healthScore;

    // ── Update vitals ──────────────────────────────────────────────

    // Sunlight: powered by brain health score (less doom-scrolling = more sun)
    state.sunlight = healthScore;

    // Water stays stable for the day once watered.
    // Only decays overnight (handled in getState new-day check).

    // Streak
    state.streakDays = streakDays;

    // ── Determine garden health from vitals ────────────────────────
    const vitalsAvg = (state.waterLevel + state.sunlight) / 2;
    const allAboveMin = state.waterLevel >= VITAL_MIN_WATER
      && state.sunlight >= VITAL_MIN_SUNLIGHT;
    const allAboveBonus = state.waterLevel >= VITAL_BONUS_WATER
      && state.sunlight >= VITAL_BONUS_SUNLIGHT;
    const anyCritical = state.waterLevel < VITAL_CRITICAL
      || state.sunlight < VITAL_CRITICAL;

    if (allAboveBonus && vitalsAvg >= 0.75) {
      state.gardenHealth = 'thriving';
    } else if (allAboveMin) {
      state.gardenHealth = 'healthy';
    } else if (anyCritical) {
      state.gardenHealth = 'wilting';
    } else {
      state.gardenHealth = 'parched';
    }

    // ── Growth logic (once per day) ────────────────────────────────
    const lastGrowDate = storage.getString('garden.lastGrowDate');
    if (lastGrowDate !== todayISO()) {
      storage.set('garden.lastGrowDate', todayISO());

      if (allAboveBonus) {
        // All vitals thriving → bonus growth (1.5 points)
        state.totalDaysGrown += 1.5;
        state.neglectStreak = 0;
      } else if (allAboveMin) {
        // All vitals above minimum → normal growth (1 point)
        state.totalDaysGrown += 1;
        state.neglectStreak = 0;
      } else if (anyCritical) {
        // A vital is critically low → neglect counter goes up
        state.neglectStreak += 1;
        // No growth today

        // After 3 consecutive neglect days, regress a stage
        if (state.neglectStreak >= NEGLECT_DAYS_TO_REGRESS) {
          const currentIdx = GROWTH_STAGES.findIndex(s => s.stage === state.growthStage);
          if (currentIdx > 0) {
            // Lose growth points back to the previous stage threshold
            const prevStage = GROWTH_STAGES[currentIdx - 1];
            state.totalDaysGrown = prevStage.daysNeeded;
          }
          state.neglectStreak = 0; // reset after regression
        }
      } else {
        // Vitals are low but not critical → no growth, no regression
        state.neglectStreak = 0;
      }
    }

    // ── NOTE: Growth stage is NOT auto-advanced here ────────────────
    // The user must tap the "Evolve" button when ready.
    // We only handle regression (neglect) automatically above.

    Garden.save(state);
    return state;
  },

  // ── Get messages based on garden state ────────────────────────────────
  getStatusMessage(state: GardenStateData): string {
    // Critical warnings first
    if (state.neglectStreak >= 2) {
      return "Your garden is suffering! It'll regress if you don't act soon.";
    }
    if (state.waterLevel < VITAL_CRITICAL) {
      return "Your garden is bone dry! Water it now before it wilts.";
    }
    if (state.sunlight < VITAL_CRITICAL) {
      return "No sunlight! Put the phone down and let your garden breathe.";
    }
    // Low warnings
    if (state.waterLevel < VITAL_MIN_WATER && !state.wateredToday) {
      return "Your garden is thirsty! Water it to keep growing.";
    }

    // Positive states
    if (state.gardenHealth === 'thriving' && state.wateredToday) {
      return "Vitals thriving! Bonus growth today!";
    }
    if (state.gardenHealth === 'healthy' && state.wateredToday) {
      return "Your garden is growing nicely. Keep it up!";
    }
    if (state.wateredToday) {
      return "Watered! Now keep your screen time low.";
    }
    return "Your garden needs water and sunlight to grow. Start with water!";
  },

  getNutrientMessage(state: GardenStateData): string {
    const waterOk = state.waterLevel >= VITAL_MIN_WATER;
    const sunOk = state.sunlight >= VITAL_MIN_SUNLIGHT;

    const missing: string[] = [];
    if (!waterOk) missing.push('water');
    if (!sunOk) missing.push('sunlight');

    if (missing.length === 0) {
      const allBonus = state.waterLevel >= VITAL_BONUS_WATER
        && state.sunlight >= VITAL_BONUS_SUNLIGHT;
      if (allBonus) {
        return "Both vitals are thriving! Your garden earns bonus growth today.";
      }
      return "Vitals are healthy. Your garden is growing today!";
    }

    if (missing.length === 2) {
      return "Both vitals are low. Your garden can't grow today. Water it and reduce screen time.";
    }

    return `Your garden needs more ${missing[0]} to grow today.`;
  },

  getGrowthInfo(stage: GrowthStage): {emoji: string; label: string; nextStage: string | null; daysToNext: number} {
    const idx = GROWTH_STAGES.findIndex(s => s.stage === stage);
    const current = GROWTH_STAGES[idx];
    const next = idx < GROWTH_STAGES.length - 1 ? GROWTH_STAGES[idx + 1] : null;
    return {
      emoji: current.emoji,
      label: current.label,
      nextStage: next ? `${next.emoji} ${next.label}` : null,
      daysToNext: next ? next.daysNeeded - current.daysNeeded : 0,
    };
  },

  /** Check if the plant has enough growth points to evolve to the next stage */
  isEvolutionReady(): boolean {
    const state = Garden.getState();
    const currentIdx = GROWTH_STAGES.findIndex(s => s.stage === state.growthStage);
    // Already at max stage
    if (currentIdx >= GROWTH_STAGES.length - 1) return false;
    const nextStage = GROWTH_STAGES[currentIdx + 1];
    return state.totalDaysGrown >= nextStage.daysNeeded;
  },

  /** Get info about the next evolution (for UI display) */
  getEvolutionInfo(): {nextStage: GrowthStage; nextLabel: string; nextEmoji: string} | null {
    const state = Garden.getState();
    const currentIdx = GROWTH_STAGES.findIndex(s => s.stage === state.growthStage);
    if (currentIdx >= GROWTH_STAGES.length - 1) return null;
    const next = GROWTH_STAGES[currentIdx + 1];
    return {nextStage: next.stage, nextLabel: next.label, nextEmoji: next.emoji};
  },

  /** Evolve to the next growth stage. Returns the new state, or null if not ready. */
  evolve(): GardenStateData | null {
    if (!Garden.isEvolutionReady()) return null;
    const state = Garden.getState();
    const currentIdx = GROWTH_STAGES.findIndex(s => s.stage === state.growthStage);
    const nextStage = GROWTH_STAGES[currentIdx + 1];
    state.growthStage = nextStage.stage;
    Garden.save(state);
    return state;
  },

  /** Check if all vitals are above minimum for growth today */
  canGrowToday(state: GardenStateData): boolean {
    return state.waterLevel >= VITAL_MIN_WATER
      && state.sunlight >= VITAL_MIN_SUNLIGHT;
  },

  /** Reset garden back to seed stage. */
  reset(): void {
    storage.remove('garden.state');
    storage.remove('garden.lastGrowDate');
    storage.remove('garden.lastDecayDate');
  },
};
