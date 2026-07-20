import {createMMKV} from 'react-native-mmkv';
import {todayISO} from '../../shared/utils/time';
import {
  type PlantRarity,
  type PlantSpecies,
  PLANT_CATALOG,
} from './plantSpecies';

const storage = createMMKV({id: 'touchgrass-settings'});

// ─── Reward Tiers ──────────────────────────────────────────────────────────
// Based on the current streak length, returns what rarity/count to award.
// Cycle resets every 30 days for another pass with the same tiers.

interface RewardTier {
  count: number;
  rarity: PlantRarity;
  label: string; // human-friendly label for the reward toast
}

function getRewardForStreakDay(streakDay: number): RewardTier {
  // Cycle: days 1–30, then repeats
  const cycleDay = ((streakDay - 1) % 30) + 1;

  if (cycleDay === 30)  return {count: 1, rarity: 'rare',      label: '30-day streak!'};
  if (cycleDay === 14)  return {count: 2, rarity: 'uncommon',   label: '2-week streak!'};
  if (cycleDay === 7)   return {count: 1, rarity: 'uncommon',   label: '1-week streak!'};
  if (cycleDay === 21)  return {count: 1, rarity: 'uncommon',   label: '3-week streak!'};
  if (cycleDay === 3)   return {count: 2, rarity: 'common',     label: '3-day streak!'};
  // All other days: 1 common seed
  return {count: 1, rarity: 'common', label: `Day ${cycleDay}`};
}

// ─── Pick seeds of a given rarity ──────────────────────────────────────────

function pickSeedsOfRarity(rarity: PlantRarity, count: number): PlantSpecies[] {
  const candidates = PLANT_CATALOG.filter(s => s.rarity === rarity);
  if (candidates.length === 0) {
    // Fallback to common if no species at this rarity
    const fallback = PLANT_CATALOG.filter(s => s.rarity === 'common');
    return Array.from({length: count}, () =>
      fallback[Math.floor(Math.random() * fallback.length)],
    );
  }
  return Array.from({length: count}, () =>
    candidates[Math.floor(Math.random() * candidates.length)],
  );
}

// ─── Public API ────────────────────────────────────────────────────────────

export interface StreakRewardResult {
  streakDay: number;
  label: string;
  seeds: {speciesId: string; name: string; emoji: string; rarity: PlantRarity}[];
}

export const StreakRewards = {
  /**
   * Check if the user is eligible for a streak reward today.
   * Returns null if already claimed today or streak is 0.
   */
  checkReward(streakDays: number): StreakRewardResult | null {
    if (streakDays <= 0) return null;

    const today = todayISO();
    const lastClaim = storage.getString('streak.lastClaimDate') ?? '';
    if (lastClaim === today) return null; // already claimed today

    const tier = getRewardForStreakDay(streakDays);
    const species = pickSeedsOfRarity(tier.rarity, tier.count);

    return {
      streakDay: streakDays,
      label: tier.label,
      seeds: species.map(s => ({
        speciesId: s.id,
        name: s.name,
        emoji: s.emoji.seed,
        rarity: s.rarity,
      })),
    };
  },

  /**
   * Mark today's streak reward as claimed.
   * Call this AFTER adding seeds to inventory and showing the toast.
   */
  markClaimed(): void {
    storage.set('streak.lastClaimDate', todayISO());
  },

  /**
   * Get the reward cycle day for display (1–30).
   */
  getCycleDay(streakDays: number): number {
    if (streakDays <= 0) return 0;
    return ((streakDays - 1) % 30) + 1;
  },

  /**
   * Preview what reward comes at a given streak day (for UI teasing).
   */
  peekNextMilestone(streakDays: number): {day: number; label: string; rarity: PlantRarity} | null {
    const milestones = [3, 7, 14, 21, 30];
    const cycleDay = ((streakDays - 1) % 30) + 1;
    const next = milestones.find(m => m > cycleDay);
    if (!next) return null;
    const tier = getRewardForStreakDay(next);
    return {day: next, label: tier.label, rarity: tier.rarity};
  },
};
