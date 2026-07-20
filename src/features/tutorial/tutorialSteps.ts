// Tutorial step definitions for the post-onboarding guided walkthrough.
//
// Each step either points to a `target` (a TutorialTarget wrapping a real
// UI element, measured at runtime via measureInWindow) OR a `tabIndex`
// (bottom-tab position 0-4, computed from screen dimensions).
//
// PRINCIPLE: short tutorials retain. The previous version had 24 steps
// that toured every screen — gen-z testers tapped Skip by step 3. This
// version is 5 steps that hit only the things a user can't reasonably
// discover by exploring: the health score's meaning, the customization
// hook (high-engagement, easy to miss), and pointers to the two
// productivity tabs (Garden, Zen). Everything else is left to be
// discovered organically. The Maintain → Replay step is the safety net
// for "wait, what was that thing?" later.

export interface TutorialStep {
  id: string;
  title: string;
  description: string;
  /** Which tab to navigate to before showing this step. */
  targetTab?: 'HomeTab' | 'GardenTab' | 'LimitsTab' | 'FocusTab' | 'SettingsTab';
  /** ID of a <TutorialTarget> in the UI. The overlay spotlights its real rect. */
  target?: string;
  /** Bottom-tab position (0=Home, 1=Garden, 2=Protect, 3=Zen, 4=Maintain). */
  tabIndex?: number;
  /** Extra pixel padding around the measured rect (default 8). */
  spotlightPadding?: number;
  /** Where the tooltip appears relative to the spotlight. */
  tooltipPosition: 'above' | 'below';
  /** Emoji shown in the tooltip header. */
  emoji: string;
}

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'mascot',
    title: 'Meet Sproutly',
    description:
      'This is Sproutly — your garden buddy. The % above them is your health score. Less screen time = higher score = happier Sproutly.',
    targetTab: 'HomeTab',
    target: 'mascot',
    spotlightPadding: 8,
    tooltipPosition: 'below',
    emoji: '🌱',
  },
  {
    id: 'customize_sproutly',
    title: 'Dress Them Up',
    description:
      'Tap Customize to give Sproutly hats, accessories, and special effects. Unlock new gear by completing focus sessions and hitting streaks.',
    targetTab: 'HomeTab',
    target: 'customize_sproutly',
    spotlightPadding: 6,
    tooltipPosition: 'below',
    emoji: '🎩',
  },
  {
    id: 'my_garden',
    title: 'Grow Your Garden',
    description:
      'Tap My Garden to plant seeds, water plants, and harvest them for leaves. Leaves buy rarer seeds with bigger rewards.',
    tabIndex: 1,
    tooltipPosition: 'above',
    emoji: '🌿',
  },
  {
    id: 'zen_tab',
    title: 'Lock In',
    description:
      'Tap Zen for focus sessions. Finishing one earns leaves and the timer keeps running on your lock screen — phone down, garden grows.',
    tabIndex: 3,
    tooltipPosition: 'above',
    emoji: '🧘',
  },
  {
    id: 'maintain_replay',
    title: 'You’re Set',
    description:
      'That’s it. Maintain has settings, theme picker, and a Replay button if you want this tour again. Now go grow something. 🌱',
    tabIndex: 4,
    tooltipPosition: 'above',
    emoji: '🔄',
  },
];
