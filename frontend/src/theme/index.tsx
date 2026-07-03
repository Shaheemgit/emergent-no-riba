import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import { getSetting, setSetting } from '../db';

export const palettes = {
  light: {
    surface: '#FFFFFF', onSurface: '#111827', surfaceSecondary: '#F3F4F6', onSurfaceSecondary: '#374151',
    surfaceTertiary: '#E5E7EB', onSurfaceTertiary: '#4B5563', surfaceInverse: '#111827', onSurfaceInverse: '#FFFFFF',
    brand: '#047857', brandPrimary: '#047857', onBrandPrimary: '#FFFFFF',
    brandSecondary: '#D1FAE5', onBrandSecondary: '#065F46', brandTertiary: '#A7F3D0', onBrandTertiary: '#065F46',
    success: '#10B981', onSuccess: '#FFFFFF', warning: '#F59E0B', onWarning: '#FFFFFF',
    error: '#EF4444', onError: '#FFFFFF', border: '#E5E7EB', borderStrong: '#D1D5DB', divider: '#F3F4F6',
  },
  dark: {
    surface: '#0B0E14', onSurface: '#F9FAFB', surfaceSecondary: '#151A22', onSurfaceSecondary: '#D1D5DB',
    surfaceTertiary: '#1F2633', onSurfaceTertiary: '#9CA3AF', surfaceInverse: '#FFFFFF', onSurfaceInverse: '#111827',
    brand: '#10B981', brandPrimary: '#10B981', onBrandPrimary: '#064E3B',
    brandSecondary: '#064E3B', onBrandSecondary: '#D1FAE5', brandTertiary: '#065F46', onBrandTertiary: '#A7F3D0',
    success: '#10B981', onSuccess: '#064E3B', warning: '#FBBF24', onWarning: '#78350F',
    error: '#F87171', onError: '#7F1D1D', border: '#1F2633', borderStrong: '#374151', divider: '#151A22',
  },
};

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, '2xl': 48, '3xl': 64 };
export const radius = { sm: 8, md: 16, lg: 24, pill: 999 };

export type ThemeMode = 'light' | 'dark' | 'system';
type Ctx = { mode: ThemeMode; setMode: (m: ThemeMode) => void; isDark: boolean; c: typeof palettes.light; };
const ThemeContext = createContext<Ctx | null>(null);

export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
  const system = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>('system');

  useEffect(() => {
    (async () => {
      const saved = await getSetting('theme');
      if (saved === 'light' || saved === 'dark' || saved === 'system') setModeState(saved);
    })();
  }, []);

  const setMode = (m: ThemeMode) => {
    setModeState(m);
    setSetting('theme', m);
  };

  const isDark = mode === 'system' ? system === 'dark' : mode === 'dark';
  const c = isDark ? palettes.dark : palettes.light;
  const value = useMemo(() => ({ mode, setMode, isDark, c }), [mode, isDark]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be within ThemeProvider');
  return ctx;
};
