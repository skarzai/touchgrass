// TouchGrass Theme System — 6 curated themes
// Each theme provides a complete color palette + gradients

export interface ThemeColors {
  // Brand / primary
  grassGreen: string;
  grassGreenDark: string;
  grassGreenLight: string;

  // Secondary
  skyBlue: string;
  skyBlueDark: string;
  skyBlueLight: string;

  // Warm accents
  sunYellow: string;
  sunYellowLight: string;
  coralOrange: string;

  // Primary aliases
  primary: string;
  primaryDark: string;
  primaryLight: string;

  // Brain states
  brainHealthy: string;
  brainOkay: string;
  brainDegraded: string;
  brainRotted: string;

  // Backgrounds
  background: string;
  surface: string;
  surfaceLight: string;
  surfaceElevated: string;
  card: string;

  // Text
  textPrimary: string;
  textSecondary: string;
  textMuted: string;

  // Status
  success: string;
  warning: string;
  error: string;
  info: string;

  // Borders
  border: string;
  borderLight: string;
}

export interface ThemeGradients {
  hero: string[];
  buttonPrimary: string[];
  buttonDanger: string[];
  buttonBlue: string[];
  cardBorder: string[];
  cardBorderWarm: string[];
  statGreen: string[];
  statBlue: string[];
  statOrange: string[];
}

export interface ThemeCategoryColors {
  Social: [string, string];
  Entertainment: [string, string];
  Productivity: [string, string];
  Games: [string, string];
  Music: [string, string];
  Other: [string, string];
}

export interface ThemeDefinition {
  id: string;
  name: string;
  emoji: string;
  isDark: boolean;
  preview: {bg: string; accent: string; surface: string};
  colors: ThemeColors;
  gradients: ThemeGradients;
  categoryColors: ThemeCategoryColors;
}

// ─── 1. Forest Dark (current default) ──────────────────────────────────────
const forestDark: ThemeDefinition = {
  id: 'forest_dark',
  name: 'Forest Dark',
  emoji: '🌲',
  isDark: true,
  preview: {bg: '#0A1A14', accent: '#34D399', surface: '#122620'},
  colors: {
    grassGreen: '#34D399',
    grassGreenDark: '#059669',
    grassGreenLight: '#6EE7B7',
    skyBlue: '#38BDF8',
    skyBlueDark: '#0284C7',
    skyBlueLight: '#7DD3FC',
    sunYellow: '#FBBF24',
    sunYellowLight: '#FDE68A',
    coralOrange: '#FB923C',
    primary: '#34D399',
    primaryDark: '#059669',
    primaryLight: '#6EE7B7',
    brainHealthy: '#34D399',
    brainOkay: '#FBBF24',
    brainDegraded: '#FB923C',
    brainRotted: '#EF4444',
    background: '#0A1A14',
    surface: '#122620',
    surfaceLight: '#1A3A30',
    surfaceElevated: '#234D3F',
    card: '#122620',
    textPrimary: '#F0FDF4',
    textSecondary: '#A7C4B8',
    textMuted: '#5E8A7A',
    success: '#34D399',
    warning: '#FBBF24',
    error: '#EF4444',
    info: '#38BDF8',
    border: '#1A3A30',
    borderLight: '#234D3F',
  },
  gradients: {
    hero: ['#059669', '#34D399', '#6EE7B7'],
    buttonPrimary: ['#34D399', '#059669'],
    buttonDanger: ['#EF4444', '#DC2626'],
    buttonBlue: ['#38BDF8', '#0284C7'],
    cardBorder: ['#34D399', '#38BDF8'],
    cardBorderWarm: ['#FBBF24', '#FB923C'],
    statGreen: ['rgba(52,211,153,0.15)', 'rgba(5,150,105,0.15)'],
    statBlue: ['rgba(56,189,248,0.15)', 'rgba(2,132,199,0.15)'],
    statOrange: ['rgba(251,146,60,0.15)', 'rgba(249,115,22,0.15)'],
  },
  categoryColors: {
    Social: ['#F472B6', '#EC4899'],
    Entertainment: ['#A78BFA', '#8B5CF6'],
    Productivity: ['#34D399', '#059669'],
    Games: ['#FB923C', '#F97316'],
    Music: ['#38BDF8', '#0284C7'],
    Other: ['#94A3B8', '#64748B'],
  },
};

// ─── 2. Morning Meadow (light forest green) ────────────────────────────────
const morningMeadow: ThemeDefinition = {
  id: 'morning_meadow',
  name: 'Morning Meadow',
  emoji: '🌿',
  isDark: false,
  preview: {bg: '#F2F7F5', accent: '#059669', surface: '#FFFFFF'},
  colors: {
    grassGreen: '#059669',
    grassGreenDark: '#047857',
    grassGreenLight: '#34D399',
    skyBlue: '#0284C7',
    skyBlueDark: '#0369A1',
    skyBlueLight: '#38BDF8',
    sunYellow: '#D97706',
    sunYellowLight: '#FBBF24',
    coralOrange: '#EA580C',
    primary: '#059669',
    primaryDark: '#047857',
    primaryLight: '#34D399',
    brainHealthy: '#059669',
    brainOkay: '#D97706',
    brainDegraded: '#EA580C',
    brainRotted: '#DC2626',
    background: '#F2F7F5',
    surface: '#FFFFFF',
    surfaceLight: '#E8F5EE',
    surfaceElevated: '#DCF0E4',
    card: '#FFFFFF',
    textPrimary: '#0A1A14',
    textSecondary: '#475D5B',
    textMuted: '#8FA8A0',
    success: '#059669',
    warning: '#D97706',
    error: '#DC2626',
    info: '#0284C7',
    border: '#D4E8DE',
    borderLight: '#E8F5EE',
  },
  gradients: {
    hero: ['#059669', '#34D399', '#6EE7B7'],
    buttonPrimary: ['#059669', '#047857'],
    buttonDanger: ['#DC2626', '#B91C1C'],
    buttonBlue: ['#0284C7', '#0369A1'],
    cardBorder: ['#059669', '#0284C7'],
    cardBorderWarm: ['#D97706', '#EA580C'],
    statGreen: ['rgba(5,150,105,0.12)', 'rgba(4,120,87,0.12)'],
    statBlue: ['rgba(2,132,199,0.12)', 'rgba(3,105,161,0.12)'],
    statOrange: ['rgba(234,88,12,0.12)', 'rgba(194,65,12,0.12)'],
  },
  categoryColors: {
    Social: ['#EC4899', '#DB2777'],
    Entertainment: ['#8B5CF6', '#7C3AED'],
    Productivity: ['#059669', '#047857'],
    Games: ['#EA580C', '#C2410C'],
    Music: ['#0284C7', '#0369A1'],
    Other: ['#64748B', '#475569'],
  },
};

// ─── 3. Golden Dunes (warm desert light) ────────────────────────────────────
const goldenDunes: ThemeDefinition = {
  id: 'golden_dunes',
  name: 'Golden Dunes',
  emoji: '🏜️',
  isDark: false,
  preview: {bg: '#FDF6EE', accent: '#E08A38', surface: '#FFFFFF'},
  colors: {
    grassGreen: '#E08A38',
    grassGreenDark: '#C87830',
    grassGreenLight: '#F0A850',
    skyBlue: '#D95F3B',
    skyBlueDark: '#B84A2A',
    skyBlueLight: '#F08060',
    sunYellow: '#E0A038',
    sunYellowLight: '#F5C87A',
    coralOrange: '#D95F3B',
    primary: '#E08A38',
    primaryDark: '#C87830',
    primaryLight: '#F0A850',
    brainHealthy: '#5B9A3E',
    brainOkay: '#E0A038',
    brainDegraded: '#D95F3B',
    brainRotted: '#C94432',
    background: '#FDF6EE',
    surface: '#FFFFFF',
    surfaceLight: '#F5EDE3',
    surfaceElevated: '#EADDCF',
    card: '#FFFFFF',
    textPrimary: '#2C1810',
    textSecondary: '#716040',
    textMuted: '#A89880',
    success: '#5B9A3E',
    warning: '#E0A038',
    error: '#C94432',
    info: '#4A90B8',
    border: '#E8DDD0',
    borderLight: '#F0E8DD',
  },
  gradients: {
    hero: ['#E08A38', '#F0A850', '#F5C87A'],
    buttonPrimary: ['#E08A38', '#C87830'],
    buttonDanger: ['#C94432', '#A83828'],
    buttonBlue: ['#4A90B8', '#3A7898'],
    cardBorder: ['#E08A38', '#D95F3B'],
    cardBorderWarm: ['#E0A038', '#D95F3B'],
    statGreen: ['rgba(224,138,56,0.12)', 'rgba(200,120,48,0.12)'],
    statBlue: ['rgba(217,95,59,0.12)', 'rgba(184,74,42,0.12)'],
    statOrange: ['rgba(224,160,56,0.12)', 'rgba(217,95,59,0.12)'],
  },
  categoryColors: {
    Social: ['#E87070', '#D05050'],
    Entertainment: ['#C08050', '#A06840'],
    Productivity: ['#5B9A3E', '#4A8030'],
    Games: ['#D95F3B', '#B84A2A'],
    Music: ['#4A90B8', '#3A7898'],
    Other: ['#A89880', '#907868'],
  },
};

// ─── 4. Deep Tide (ocean dark) ──────────────────────────────────────────────
const deepTide: ThemeDefinition = {
  id: 'deep_tide',
  name: 'Deep Tide',
  emoji: '🌊',
  isDark: true,
  preview: {bg: '#0B1526', accent: '#3AADEB', surface: '#111E33'},
  colors: {
    grassGreen: '#3AADEB',
    grassGreenDark: '#0A7ABF',
    grassGreenLight: '#7DD3FC',
    skyBlue: '#2BD9A8',
    skyBlueDark: '#1AAE88',
    skyBlueLight: '#6EE7C0',
    sunYellow: '#F0C040',
    sunYellowLight: '#F5D870',
    coralOrange: '#F08060',
    primary: '#3AADEB',
    primaryDark: '#0A7ABF',
    primaryLight: '#7DD3FC',
    brainHealthy: '#2BD9A8',
    brainOkay: '#F0C040',
    brainDegraded: '#F08060',
    brainRotted: '#F06060',
    background: '#0B1526',
    surface: '#111E33',
    surfaceLight: '#182A42',
    surfaceElevated: '#1F3454',
    card: '#111E33',
    textPrimary: '#E8F1FA',
    textSecondary: '#8AACC0',
    textMuted: '#4E7490',
    success: '#2BD9A8',
    warning: '#F0C040',
    error: '#F06060',
    info: '#3AADEB',
    border: '#182A42',
    borderLight: '#1F3454',
  },
  gradients: {
    hero: ['#0A5F8A', '#3AADEB', '#7DD3FC'],
    buttonPrimary: ['#3AADEB', '#0A7ABF'],
    buttonDanger: ['#F06060', '#D04040'],
    buttonBlue: ['#2BD9A8', '#1AAE88'],
    cardBorder: ['#3AADEB', '#2BD9A8'],
    cardBorderWarm: ['#F0C040', '#F08060'],
    statGreen: ['rgba(58,173,235,0.15)', 'rgba(10,122,191,0.15)'],
    statBlue: ['rgba(43,217,168,0.15)', 'rgba(26,174,136,0.15)'],
    statOrange: ['rgba(240,192,64,0.15)', 'rgba(240,128,96,0.15)'],
  },
  categoryColors: {
    Social: ['#F472B6', '#EC4899'],
    Entertainment: ['#A78BFA', '#8B5CF6'],
    Productivity: ['#2BD9A8', '#1AAE88'],
    Games: ['#F08060', '#E06040'],
    Music: ['#3AADEB', '#0A7ABF'],
    Other: ['#8AACC0', '#4E7490'],
  },
};

// ─── 5. Twilight Garden (lavender dark) ─────────────────────────────────────
const twilightGarden: ThemeDefinition = {
  id: 'twilight_garden',
  name: 'Twilight Garden',
  emoji: '🔮',
  isDark: true,
  preview: {bg: '#141020', accent: '#9B7AE8', surface: '#1C1730'},
  colors: {
    grassGreen: '#9B7AE8',
    grassGreenDark: '#7A5CC8',
    grassGreenLight: '#C4A8FF',
    skyBlue: '#E87ABF',
    skyBlueDark: '#C85AA0',
    skyBlueLight: '#F0A0D0',
    sunYellow: '#E8C44A',
    sunYellowLight: '#F0D878',
    coralOrange: '#E87A70',
    primary: '#9B7AE8',
    primaryDark: '#7A5CC8',
    primaryLight: '#C4A8FF',
    brainHealthy: '#6ECF8E',
    brainOkay: '#E8C44A',
    brainDegraded: '#E87A70',
    brainRotted: '#E85A6E',
    background: '#141020',
    surface: '#1C1730',
    surfaceLight: '#262040',
    surfaceElevated: '#322A52',
    card: '#1C1730',
    textPrimary: '#EDE8F5',
    textSecondary: '#A99BC4',
    textMuted: '#6E5F8A',
    success: '#6ECF8E',
    warning: '#E8C44A',
    error: '#E85A6E',
    info: '#7AB0E8',
    border: '#262040',
    borderLight: '#322A52',
  },
  gradients: {
    hero: ['#6E4DC0', '#9B7AE8', '#C4A8FF'],
    buttonPrimary: ['#9B7AE8', '#7A5CC8'],
    buttonDanger: ['#E85A6E', '#C84050'],
    buttonBlue: ['#7AB0E8', '#5A90C8'],
    cardBorder: ['#9B7AE8', '#E87ABF'],
    cardBorderWarm: ['#E8C44A', '#E87A70'],
    statGreen: ['rgba(155,122,232,0.15)', 'rgba(122,92,200,0.15)'],
    statBlue: ['rgba(232,122,191,0.15)', 'rgba(200,90,160,0.15)'],
    statOrange: ['rgba(232,196,74,0.15)', 'rgba(232,122,112,0.15)'],
  },
  categoryColors: {
    Social: ['#E87ABF', '#C85AA0'],
    Entertainment: ['#9B7AE8', '#7A5CC8'],
    Productivity: ['#6ECF8E', '#50B070'],
    Games: ['#E87A70', '#C85A50'],
    Music: ['#7AB0E8', '#5A90C8'],
    Other: ['#A99BC4', '#6E5F8A'],
  },
};

// ─── 6. Sakura (cherry blossom light) ───────────────────────────────────────
const sakura: ThemeDefinition = {
  id: 'sakura',
  name: 'Sakura',
  emoji: '🌸',
  isDark: false,
  preview: {bg: '#FFF5F7', accent: '#E8649A', surface: '#FFFFFF'},
  colors: {
    grassGreen: '#E8649A',
    grassGreenDark: '#D04882',
    grassGreenLight: '#F5A0C0',
    skyBlue: '#8BB5C4',
    skyBlueDark: '#6A9AAE',
    skyBlueLight: '#A8D0E0',
    sunYellow: '#E0A846',
    sunYellowLight: '#F0C878',
    coralOrange: '#E08A70',
    primary: '#E8649A',
    primaryDark: '#D04882',
    primaryLight: '#F5A0C0',
    brainHealthy: '#5EB88A',
    brainOkay: '#E0A846',
    brainDegraded: '#E08A70',
    brainRotted: '#D94F5C',
    background: '#FFF5F7',
    surface: '#FFFFFF',
    surfaceLight: '#FCEDEF',
    surfaceElevated: '#F8D9DE',
    card: '#FFFFFF',
    textPrimary: '#33272A',
    textSecondary: '#594A4E',
    textMuted: '#9E8A90',
    success: '#5EB88A',
    warning: '#E0A846',
    error: '#D94F5C',
    info: '#5A9EB8',
    border: '#F0D8DC',
    borderLight: '#F8E8EB',
  },
  gradients: {
    hero: ['#D44880', '#E8649A', '#F5A0C0'],
    buttonPrimary: ['#E8649A', '#D04882'],
    buttonDanger: ['#D94F5C', '#B83A48'],
    buttonBlue: ['#5A9EB8', '#4A88A0'],
    cardBorder: ['#E8649A', '#8BB5C4'],
    cardBorderWarm: ['#E0A846', '#E08A70'],
    statGreen: ['rgba(232,100,154,0.12)', 'rgba(208,72,130,0.12)'],
    statBlue: ['rgba(139,181,196,0.12)', 'rgba(106,154,174,0.12)'],
    statOrange: ['rgba(224,168,70,0.12)', 'rgba(224,138,112,0.12)'],
  },
  categoryColors: {
    Social: ['#E8649A', '#D04882'],
    Entertainment: ['#B888D0', '#9A6AB8'],
    Productivity: ['#5EB88A', '#48A070'],
    Games: ['#E08A70', '#C87058'],
    Music: ['#8BB5C4', '#6A9AAE'],
    Other: ['#9E8A90', '#807078'],
  },
};

// ─── Export ─────────────────────────────────────────────────────────────────
export const ALL_THEMES: ThemeDefinition[] = [
  forestDark,
  morningMeadow,
  goldenDunes,
  deepTide,
  twilightGarden,
  sakura,
];

export const THEMES_MAP: Record<string, ThemeDefinition> = {};
for (const t of ALL_THEMES) {
  THEMES_MAP[t.id] = t;
}

export function getThemeById(id: string): ThemeDefinition {
  return THEMES_MAP[id] ?? forestDark;
}
