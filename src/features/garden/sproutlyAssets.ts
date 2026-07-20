import {ImageSourcePropType} from 'react-native';
import type {GrowthStage, GardenHealth} from './gardenState';

// ── Expression type ─────────────────────────────────────────────────────────
export type SproutlyExpression = 'happy' | 'neutral' | 'parched' | 'sad';

/**
 * Sproutly evolution images — DEFAULT / NEUTRAL variants (eyes open, active).
 * Used on Garden, Home, Protect, Settings screens.
 */
const SPROUTLY_DEFAULT_IMAGES: Record<GrowthStage, ImageSourcePropType> = {
  seed: require('../../../assets/sproutly-seed-default.png'),
  sprout: require('../../../assets/sproutly-sprout-default.png'),
  sapling: require('../../../assets/sproutly-sapling-default.png'),
  bloom: require('../../../assets/sproutly-bloom-default.png'),
  tree: require('../../../assets/sproutly-tree-default.png'),
};

/**
 * Sproutly evolution images — HAPPY variants (sparkly eyes, big smile).
 * Shown when garden health is 'thriving'.
 */
const SPROUTLY_HAPPY_IMAGES: Record<GrowthStage, ImageSourcePropType> = {
  seed: require('../../../assets/sproutly-seed-happy.png'),
  sprout: require('../../../assets/sproutly-sprout-happy.png'),
  sapling: require('../../../assets/sproutly-sapling-happy.png'),
  bloom: require('../../../assets/sproutly-bloom-happy.png'),
  tree: require('../../../assets/sproutly-tree-happy.png'),
};

/**
 * Sproutly evolution images — PARCHED variants (lime green body, sad expression).
 * Shown when garden health is 'parched' — mascot is sad but not yet sick.
 */
const SPROUTLY_PARCHED_IMAGES: Record<GrowthStage, ImageSourcePropType> = {
  seed: require('../../../assets/sproutly-seed-parched.png'),
  sprout: require('../../../assets/sproutly-sprout-parched.png'),
  sapling: require('../../../assets/sproutly-sapling-parched.png'),
  bloom: require('../../../assets/sproutly-bloom-parched.png'),
  tree: require('../../../assets/sproutly-tree-parched.png'),
};

/**
 * Sproutly evolution images — SAD / WILTING variants (pale, desaturated, sad).
 * Shown when garden health is 'wilting' — the mascot is visibly sick.
 */
const SPROUTLY_SAD_IMAGES: Record<GrowthStage, ImageSourcePropType> = {
  seed: require('../../../assets/sproutly-seed-sad.png'),
  sprout: require('../../../assets/sproutly-sprout-sad.png'),
  sapling: require('../../../assets/sproutly-sapling-sad.png'),
  bloom: require('../../../assets/sproutly-bloom-sad.png'),
  tree: require('../../../assets/sproutly-tree-sad.png'),
};

/**
 * Sproutly evolution images — ZEN variants (meditating, eyes closed).
 * Used on the Zen Sanctuary screen.
 */
const SPROUTLY_ZEN_IMAGES: Record<GrowthStage, ImageSourcePropType> = {
  seed: require('../../../assets/sproutly-seed-zen.png'),
  sprout: require('../../../assets/sproutly-sprout-zen.png'),
  sapling: require('../../../assets/sproutly-sapling-zen.png'),
  bloom: require('../../../assets/sproutly-bloom-zen.png'),
  tree: require('../../../assets/sproutly-tree-zen.png'),
};

/** Map garden health to expression. */
export function healthToExpression(health: GardenHealth): SproutlyExpression {
  switch (health) {
    case 'thriving':
      return 'happy';
    case 'healthy':
      return 'neutral';
    case 'parched':
      return 'parched';
    case 'wilting':
      return 'sad';
    default:
      return 'neutral';
  }
}

/**
 * Get the default (neutral) Sproutly image for a given growth stage.
 */
export function getSproutlyImage(stage: GrowthStage): ImageSourcePropType {
  return SPROUTLY_DEFAULT_IMAGES[stage] ?? SPROUTLY_DEFAULT_IMAGES.sprout;
}

/**
 * Get the mood-reactive Sproutly image for a given growth stage and garden health.
 */
export function getSproutlyMoodImage(
  stage: GrowthStage,
  health: GardenHealth,
): ImageSourcePropType {
  const expression = healthToExpression(health);
  switch (expression) {
    case 'happy':
      return SPROUTLY_HAPPY_IMAGES[stage] ?? SPROUTLY_HAPPY_IMAGES.sprout;
    case 'parched':
      return SPROUTLY_PARCHED_IMAGES[stage] ?? SPROUTLY_PARCHED_IMAGES.sprout;
    case 'sad':
      return SPROUTLY_SAD_IMAGES[stage] ?? SPROUTLY_SAD_IMAGES.sprout;
    case 'neutral':
    default:
      return SPROUTLY_DEFAULT_IMAGES[stage] ?? SPROUTLY_DEFAULT_IMAGES.sprout;
  }
}

/**
 * Get the zen (meditating) Sproutly image for a given growth stage.
 *
 * NOTE: The sprout / sapling / bloom zen PNGs were generated with the hands
 * drawn right at the canvas edge (10–11px margins) — the fingers get clipped
 * inside the asset file itself. Until those three assets are regenerated with
 * proper safe margins, we always return the tree-zen variant (59px margins on
 * both sides, fully-drawn hands). Accepts `stage` for future-compat once the
 * assets are fixed; currently unused.
 */
export function getSproutlyZenImage(_stage: GrowthStage): ImageSourcePropType {
  return SPROUTLY_ZEN_IMAGES.tree;
}

/**
 * Default Sproutly image (sprout stage) for screens that don't track garden state.
 */
export const SPROUTLY_DEFAULT = SPROUTLY_DEFAULT_IMAGES.sprout;

/**
 * Small version for tab bar / headers.
 */
export const SPROUTLY_SMALL = SPROUTLY_DEFAULT_IMAGES.sprout;
