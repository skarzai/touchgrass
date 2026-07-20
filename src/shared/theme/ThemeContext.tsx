import React, {createContext, useContext, useState, useCallback, useMemo} from 'react';
import {getThemeById, type ThemeDefinition} from './themes';
import {applyTheme} from './colors';
import {Settings} from '../../db/settingsRepository';

interface ThemeContextValue {
  theme: ThemeDefinition;
  themeVersion: number; // bumped on every change so useMemo deps work
  switchTheme: (themeId: string) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({children}: {children: React.ReactNode}) {
  const [themeId, setThemeId] = useState(() => Settings.getThemeId());
  const [version, setVersion] = useState(0);

  const theme = useMemo(() => getThemeById(themeId), [themeId]);

  const switchTheme = useCallback((newId: string) => {
    Settings.setThemeId(newId);
    applyTheme(newId); // mutate the exported colors/gradients objects
    setThemeId(newId);
    setVersion(v => v + 1);
  }, []);

  const value = useMemo(
    () => ({theme, themeVersion: version, switchTheme}),
    [theme, version, switchTheme],
  );

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return ctx;
}
