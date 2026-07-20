// ─── Plant Species Catalog ──────────────────────────────────────────────────

export type PlantRarity = 'common' | 'uncommon' | 'rare' | 'legendary';

export type PlotGrowthStage = 'empty' | 'seed' | 'sprout' | 'growing' | 'mature' | 'wilting' | 'dead';

export interface PlantSpecies {
  id: string;
  name: string;
  rarity: PlantRarity;
  emoji: Record<PlotGrowthStage, string>;
  growthDays: number; // real days from seed → mature at normal rate
  description: string;
  unlockCondition: {
    type: 'default' | 'focusSessions' | 'streakDays' | 'plantsGrown';
    threshold: number;
  };
}

// ─── Rarity weights for random seed drops ───────────────────────────────────
const RARITY_WEIGHTS: Record<PlantRarity, number> = {
  common: 50,
  uncommon: 30,
  rare: 15,
  legendary: 5,
};

// ─── The Catalog ────────────────────────────────────────────────────────────
export const PLANT_CATALOG: PlantSpecies[] = [
  {
    id: 'daisy',
    name: 'Daisy',
    rarity: 'common',
    emoji: {empty: '', seed: '🟤', sprout: '🌱', growing: '🌿', mature: '🌼', wilting: '🥀', dead: ''},
    growthDays: 3,
    description: 'A cheerful little flower. Quick to grow!',
    unlockCondition: {type: 'default', threshold: 0},
  },
  {
    id: 'sunflower',
    name: 'Sunflower',
    rarity: 'common',
    emoji: {empty: '', seed: '🟤', sprout: '🌱', growing: '🌿', mature: '🌻', wilting: '🥀', dead: ''},
    growthDays: 5,
    description: 'Tall and bright. Loves the sunlight.',
    unlockCondition: {type: 'default', threshold: 0},
  },
  {
    id: 'tulip',
    name: 'Tulip',
    rarity: 'common',
    emoji: {empty: '', seed: '🟤', sprout: '🌱', growing: '🌿', mature: '🌷', wilting: '🥀', dead: ''},
    growthDays: 4,
    description: 'Elegant and colorful.',
    unlockCondition: {type: 'focusSessions', threshold: 3},
  },
  {
    id: 'cactus',
    name: 'Cactus',
    rarity: 'uncommon',
    emoji: {empty: '', seed: '🟤', sprout: '🌱', growing: '🪴', mature: '🌵', wilting: '🥀', dead: ''},
    growthDays: 7,
    description: 'Tough and resilient. Takes time but hard to kill.',
    unlockCondition: {type: 'focusSessions', threshold: 7},
  },
  {
    id: 'bonsai',
    name: 'Bonsai',
    rarity: 'uncommon',
    emoji: {empty: '', seed: '🟤', sprout: '🌱', growing: '🪴', mature: '🌳', wilting: '🥀', dead: ''},
    growthDays: 10,
    description: 'A miniature masterpiece. Patience rewarded.',
    unlockCondition: {type: 'streakDays', threshold: 5},
  },
  {
    id: 'mushroom',
    name: 'Mushroom',
    rarity: 'uncommon',
    emoji: {empty: '', seed: '🟤', sprout: '🌱', growing: '🌿', mature: '🍄', wilting: '🥀', dead: ''},
    growthDays: 6,
    description: 'Mysterious and fun. Loves a well-watered garden.',
    unlockCondition: {type: 'plantsGrown', threshold: 5},
  },
  {
    id: 'cherry_blossom',
    name: 'Cherry Blossom',
    rarity: 'rare',
    emoji: {empty: '', seed: '🟤', sprout: '🌱', growing: '🌿', mature: '🌸', wilting: '🥀', dead: ''},
    growthDays: 14,
    description: 'Rare and breathtaking. Worth the wait.',
    unlockCondition: {type: 'focusSessions', threshold: 15},
  },
  {
    id: 'crystal_flower',
    name: 'Crystal Flower',
    rarity: 'legendary',
    emoji: {empty: '', seed: '🟤', sprout: '🌱', growing: '💎', mature: '🪷', wilting: '🥀', dead: ''},
    growthDays: 21,
    description: 'Legendary. Only the most dedicated gardeners grow these.',
    unlockCondition: {type: 'streakDays', threshold: 14},
  },
  {
    id: 'phoenix_rose',
    name: 'Phoenix Rose',
    rarity: 'legendary',
    emoji: {empty: '', seed: '🟤', sprout: '🌱', growing: '🔥', mature: '🌹', wilting: '🥀', dead: ''},
    growthDays: 25,
    description: 'Reborn from focus and fire. Said to bloom redder after every wilt.',
    unlockCondition: {type: 'streakDays', threshold: 30},
  },
  {
    id: 'moonpetal',
    name: 'Moonpetal',
    rarity: 'legendary',
    emoji: {empty: '', seed: '🟤', sprout: '🌱', growing: '🌙', mature: '🌺', wilting: '🥀', dead: ''},
    growthDays: 22,
    description: 'Blooms only when the gardener’s mind is quiet. Glows softly in the dark.',
    unlockCondition: {type: 'focusSessions', threshold: 50},
  },
  {
    id: 'lucky_clover',
    name: 'Lucky Clover',
    rarity: 'legendary',
    emoji: {empty: '', seed: '🟤', sprout: '🌱', growing: '☘️', mature: '🍀', wilting: '🥀', dead: ''},
    growthDays: 18,
    description: 'Multiplies the leaves earned from neighboring plots when harvested. Bring on the streaks.',
    unlockCondition: {type: 'plantsGrown', threshold: 20},
  },
  {
    id: 'star_bonsai',
    name: 'Star Bonsai',
    rarity: 'legendary',
    emoji: {empty: '', seed: '🟤', sprout: '🌱', growing: '✨', mature: '🌟', wilting: '🥀', dead: ''},
    growthDays: 30,
    description: 'A constellation distilled into a tree. The pinnacle of garden mastery — 100 days of pure focus.',
    unlockCondition: {type: 'streakDays', threshold: 100},
  },
];

// ─── Helpers ────────────────────────────────────────────────────────────────

export function getSpeciesById(id: string): PlantSpecies | undefined {
  return PLANT_CATALOG.find(s => s.id === id);
}

export function getPlantEmoji(speciesId: string, stage: PlotGrowthStage): string {
  const species = getSpeciesById(speciesId);
  if (!species) return '';
  return species.emoji[stage] || '';
}

export function getUnlockedSpecies(
  focusSessions: number,
  streakDays: number,
  plantsGrown: number,
): PlantSpecies[] {
  return PLANT_CATALOG.filter(s => {
    switch (s.unlockCondition.type) {
      case 'default':
        return true;
      case 'focusSessions':
        return focusSessions >= s.unlockCondition.threshold;
      case 'streakDays':
        return streakDays >= s.unlockCondition.threshold;
      case 'plantsGrown':
        return plantsGrown >= s.unlockCondition.threshold;
    }
  });
}

export function isSpeciesUnlocked(
  species: PlantSpecies,
  focusSessions: number,
  streakDays: number,
  plantsGrown: number,
): boolean {
  switch (species.unlockCondition.type) {
    case 'default':
      return true;
    case 'focusSessions':
      return focusSessions >= species.unlockCondition.threshold;
    case 'streakDays':
      return streakDays >= species.unlockCondition.threshold;
    case 'plantsGrown':
      return plantsGrown >= species.unlockCondition.threshold;
  }
}

/** Pick a random species from unlocked pool, weighted by rarity */
export function pickRandomSpecies(
  focusSessions: number,
  streakDays: number,
  plantsGrown: number,
): PlantSpecies {
  const unlocked = getUnlockedSpecies(focusSessions, streakDays, plantsGrown);
  if (unlocked.length === 0) return PLANT_CATALOG[0]; // fallback to daisy

  // Build weighted array
  const weighted: PlantSpecies[] = [];
  for (const sp of unlocked) {
    const weight = RARITY_WEIGHTS[sp.rarity];
    for (let i = 0; i < weight; i++) {
      weighted.push(sp);
    }
  }

  return weighted[Math.floor(Math.random() * weighted.length)];
}

export function rarityColor(rarity: PlantRarity): string {
  switch (rarity) {
    case 'common': return '#9CA3AF';
    case 'uncommon': return '#34D399';
    case 'rare': return '#60A5FA';
    case 'legendary': return '#FBBF24';
  }
}
