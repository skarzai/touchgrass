// TouchGrass — Dynamic Theme Colors
// Reads the active theme from MMKV at module init.
// `applyTheme()` mutates these exports in-place so running components
// pick up new values on the next render cycle.

import {createMMKV} from 'react-native-mmkv';
import {getThemeById} from './themes';

const storage = createMMKV({id: 'touchgrass-settings'});

function activeThemeId(): string {
  return storage.getString('theme.id') ?? 'forest_dark';
}

// ── Initialise from persisted theme ─────────────────────────────────────────
const initial = getThemeById(activeThemeId());

export const colors: Record<string, string> = {...initial.colors};
export const gradients: Record<string, string[]> = {};
for (const [k, v] of Object.entries(initial.gradients)) {
  gradients[k] = [...v];
}

export const categoryColors: Record<string, [string, string]> = {};
for (const [k, v] of Object.entries(initial.categoryColors)) {
  categoryColors[k] = [...v] as [string, string];
}

// ── Apply a new theme (mutates the exports in-place) ────────────────────────
export function applyTheme(themeId: string): void {
  const theme = getThemeById(themeId);
  // Mutate colors
  for (const [k, v] of Object.entries(theme.colors)) {
    (colors as any)[k] = v;
  }
  // Mutate gradients
  for (const key of Object.keys(gradients)) {
    delete gradients[key];
  }
  for (const [k, v] of Object.entries(theme.gradients)) {
    gradients[k] = [...v];
  }
  // Mutate categoryColors
  for (const key of Object.keys(categoryColors)) {
    delete categoryColors[key];
  }
  for (const [k, v] of Object.entries(theme.categoryColors)) {
    categoryColors[k] = [...v] as [string, string];
  }
}

export type ColorKey = keyof typeof colors;
