/**
 * TouchGrass Avatar Accessories Catalog
 *
 * Each accessory is an emoji overlay positioned relative to the mascot.
 * Items can be free, earned via streaks/milestones, or Pro-only.
 */

export type AccessorySlot = 'hat' | 'face' | 'neck' | 'effect';

export type UnlockCondition =
  | {type: 'free'}
  | {type: 'streak'; days: number}
  | {type: 'focusSessions'; count: number}
  | {type: 'examSessions'; count: number}
  | {type: 'pro'};

export interface Accessory {
  id: string;
  name: string;
  emoji: string;
  slot: AccessorySlot;
  /** Position offset from mascot center, as fraction of mascot size */
  offsetX: number; // -0.5 to 0.5 (left to right)
  offsetY: number; // -0.5 to 0.5 (top to bottom)
  /** Scale relative to mascot size (0.2 = 20% of mascot width) */
  scale: number;
  /** Rotation in degrees */
  rotation?: number;
  unlock: UnlockCondition;
  description: string;
}

// ─── Catalog ────────────────────────────────────────────────────────────────

export const ACCESSORIES: Accessory[] = [
  // ─── Hats ─────────────────────────────────────────────────────────
  {
    id: 'hat-cap',
    name: 'Baseball Cap',
    emoji: '🧢',
    slot: 'hat',
    offsetX: 0,
    offsetY: -0.42,
    scale: 0.35,
    rotation: -5,
    unlock: {type: 'free'},
    description: 'Classic cap. Keep it casual.',
  },
  {
    id: 'hat-tophat',
    name: 'Top Hat',
    emoji: '🎩',
    slot: 'hat',
    offsetX: 0,
    offsetY: -0.44,
    scale: 0.35,
    unlock: {type: 'streak', days: 3},
    description: 'Fancy! 3-day streak to unlock.',
  },
  {
    id: 'hat-crown',
    name: 'Crown',
    emoji: '👑',
    slot: 'hat',
    offsetX: 0,
    offsetY: -0.44,
    scale: 0.32,
    unlock: {type: 'streak', days: 7},
    description: 'Royalty. 7-day streak to earn this.',
  },
  {
    id: 'hat-grad',
    name: 'Grad Cap',
    emoji: '🎓',
    slot: 'hat',
    offsetX: 0,
    offsetY: -0.44,
    scale: 0.33,
    rotation: -8,
    unlock: {type: 'examSessions', count: 10},
    description: 'Complete 10 Exam Mode sessions.',
  },
  {
    id: 'hat-cowboy',
    name: 'Cowboy Hat',
    emoji: '🤠',
    slot: 'hat',
    offsetX: 0,
    offsetY: -0.40,
    scale: 0.38,
    unlock: {type: 'streak', days: 30},
    description: 'Yeehaw! 30-day streak legend.',
  },
  {
    id: 'hat-bow',
    name: 'Pink Bow',
    emoji: '🎀',
    slot: 'hat',
    offsetX: 0.18,
    offsetY: -0.38,
    scale: 0.25,
    rotation: 15,
    unlock: {type: 'free'},
    description: 'Cute and free!',
  },
  {
    id: 'hat-helmet',
    name: 'Warrior Helmet',
    emoji: '🪖',
    slot: 'hat',
    offsetX: 0,
    offsetY: -0.42,
    scale: 0.33,
    unlock: {type: 'streak', days: 14},
    description: 'Battle-tested. 14-day streak.',
  },
  {
    id: 'hat-party',
    name: 'Party Hat',
    emoji: '🥳',
    slot: 'hat',
    offsetX: 0,
    offsetY: -0.42,
    scale: 0.30,
    rotation: -10,
    unlock: {type: 'focusSessions', count: 1},
    description: 'Complete your first focus session!',
  },

  // ─── Anime / Special ────────────────────────────────────────────────
  {
    id: 'hat-headband',
    name: 'Ninja Headband',
    emoji: '🥷',
    slot: 'hat',
    offsetX: 0,
    offsetY: -0.38,
    scale: 0.35,
    unlock: {type: 'focusSessions', count: 10},
    description: 'Believe it! 10 focus sessions.',
  },
  {
    id: 'neck-shuriken',
    name: 'Shuriken',
    emoji: '🌀',
    slot: 'neck',
    offsetX: 0,
    offsetY: 0,
    scale: 1.0,
    rotation: 0,
    unlock: {type: 'streak', days: 14},
    description: 'Hidden technique! 14-day streak.',
  },
  {
    id: 'effect-saiyan-aura',
    name: 'Power Aura',
    emoji: '🔥',
    slot: 'effect',
    offsetX: 0,
    offsetY: 0,
    scale: 0.30,
    unlock: {type: 'streak', days: 10},
    description: 'Ascend beyond! 10-day streak.',
  },
  {
    id: 'effect-sharingan',
    name: 'Chakra Swirl',
    emoji: '🌀',
    slot: 'effect',
    offsetX: 0,
    offsetY: 0,
    scale: 0.28,
    unlock: {type: 'examSessions', count: 10},
    description: 'Unleash your inner ninja. 10 exam sessions.',
  },

  // ─── Face / Glasses ───────────────────────────────────────────────
  {
    id: 'face-sunglasses',
    name: 'Sunglasses',
    emoji: '🕶️',
    slot: 'face',
    offsetX: 0,
    offsetY: -0.05,
    scale: 0.30,
    unlock: {type: 'free'},
    description: 'Cool factor: max.',
  },
  {
    id: 'face-nerd',
    name: 'Nerd Glasses',
    emoji: '🤓',
    slot: 'face',
    offsetX: 0,
    offsetY: -0.04,
    scale: 0.28,
    unlock: {type: 'examSessions', count: 5},
    description: '5 Exam Mode sessions. Big brain energy.',
  },
  {
    id: 'face-monocle',
    name: 'Monocle',
    emoji: '🧐',
    slot: 'face',
    offsetX: 0.08,
    offsetY: -0.05,
    scale: 0.26,
    unlock: {type: 'streak', days: 5},
    description: 'Distinguished. 5-day streak.',
  },
  {
    id: 'face-goggles',
    name: 'Goggles',
    emoji: '🥽',
    slot: 'face',
    offsetX: 0,
    offsetY: 0,
    scale: 1.0,
    unlock: {type: 'focusSessions', count: 15},
    description: 'Ready for adventure. 15 sessions.',
  },

  // ─── Neck / Jewelry ───────────────────────────────────────────────
  {
    id: 'neck-goldchain',
    name: 'Gold Chain',
    emoji: '🔗',
    slot: 'neck',
    offsetX: 0,
    offsetY: 0,
    scale: 1.0,
    unlock: {type: 'free'},
    description: 'Drip check. Free for everyone.',
  },
  {
    id: 'neck-bling',
    name: 'Dollar Bling',
    emoji: '💲',
    slot: 'neck',
    offsetX: 0,
    offsetY: 0,
    scale: 1.0,
    unlock: {type: 'streak', days: 7},
    description: 'Olympic-level discipline. 7-day streak.',
  },
  {
    id: 'neck-diamond',
    name: 'Diamond Chain',
    emoji: '💎',
    slot: 'neck',
    offsetX: 0,
    offsetY: 0.28,
    scale: 0.22,
    unlock: {type: 'pro'},
    description: 'Drip. TouchGrass Pro exclusive.',
  },
  {
    id: 'neck-hoops',
    name: 'Hoop Earrings',
    emoji: '✨',
    slot: 'neck',
    offsetX: 0,
    offsetY: 0,
    scale: 1.0,
    unlock: {type: 'focusSessions', count: 50},
    description: 'Iced out. 50 focus sessions completed.',
  },
  {
    id: 'neck-airpods',
    name: 'AirPods',
    emoji: '🎧',
    slot: 'neck',
    offsetX: 0,
    offsetY: 0,
    scale: 1.0,
    unlock: {type: 'streak', days: 7},
    description: 'Tuned in. 7-day streak.',
  },
  {
    id: 'neck-heart',
    name: 'Heart Necklace',
    emoji: '❤️',
    slot: 'neck',
    offsetX: 0,
    offsetY: 0.30,
    scale: 0.20,
    unlock: {type: 'free'},
    description: 'Show your brain some love.',
  },

  // ─── Effects / Aura ───────────────────────────────────────────────
  {
    id: 'effect-sparkle',
    name: 'Sparkle',
    emoji: '✨',
    slot: 'effect',
    offsetX: 0.30,
    offsetY: -0.30,
    scale: 0.22,
    unlock: {type: 'free'},
    description: 'A little shimmer never hurt.',
  },
  {
    id: 'effect-fire',
    name: 'On Fire',
    emoji: '🔥',
    slot: 'effect',
    offsetX: -0.30,
    offsetY: -0.25,
    scale: 0.25,
    unlock: {type: 'streak', days: 5},
    description: 'You\'re on fire! 5-day streak.',
  },
  {
    id: 'effect-rainbow',
    name: 'Rainbow Aura',
    emoji: '🌈',
    slot: 'effect',
    offsetX: 0.32,
    offsetY: -0.10,
    scale: 0.28,
    unlock: {type: 'pro'},
    description: 'Radiant. TouchGrass Pro exclusive.',
  },
  {
    id: 'effect-stars',
    name: 'Starry',
    emoji: '💫',
    slot: 'effect',
    offsetX: -0.28,
    offsetY: -0.32,
    scale: 0.22,
    unlock: {type: 'streak', days: 10},
    description: 'Cosmic vibes. 10-day streak.',
  },
  {
    id: 'effect-lightning',
    name: 'Lightning',
    emoji: '⚡',
    slot: 'effect',
    offsetX: 0.28,
    offsetY: 0.05,
    scale: 0.24,
    unlock: {type: 'focusSessions', count: 25},
    description: 'Electric. 25 focus sessions.',
  },
  {
    id: 'effect-leaf',
    name: 'Leaf',
    emoji: '🍃',
    slot: 'effect',
    offsetX: -0.32,
    offsetY: 0.10,
    scale: 0.22,
    unlock: {type: 'free'},
    description: 'Touch grass energy. Free!',
  },
];

// Helpers
export function getAccessoryById(id: string): Accessory | undefined {
  return ACCESSORIES.find(a => a.id === id);
}

export function getAccessoriesBySlot(slot: AccessorySlot): Accessory[] {
  return ACCESSORIES.filter(a => a.slot === slot);
}

export function getUnlockLabel(unlock: UnlockCondition): string {
  switch (unlock.type) {
    case 'free':
      return 'Free';
    case 'streak':
      return `${unlock.days}-day streak`;
    case 'focusSessions':
      return `${unlock.count} focus sessions`;
    case 'examSessions':
      return `${unlock.count} exam sessions`;
    case 'pro':
      return 'TouchGrass Pro';
  }
}

export const SLOT_LABELS: Record<AccessorySlot, {label: string; emoji: string}> = {
  hat: {label: 'Hats', emoji: '🎩'},
  face: {label: 'Glasses', emoji: '🕶️'},
  neck: {label: 'Jewelry', emoji: '💎'},
  effect: {label: 'Effects', emoji: '✨'},
};
