import '@/global.css';

import { Platform } from 'react-native';

export const DarkColors = {
  background: '#0e150f',
  surface: '#1a221b',
  primary: '#4ade80',
  danger: '#f87171',
  text: '#ffffff',
  textMuted: '#9ca3af',
  border: '#2d3748',
} as const;

export const LightColors = {
  background: '#f4f7f5',
  surface: '#ffffff',
  primary: '#16a34a',
  danger: '#dc2626',
  text: '#111827',
  textMuted: '#6b7280',
  border: '#e5e7eb',
} as const;

// Backward-compat alias — statically used by files that haven't migrated yet
export const Colors = DarkColors;

export type ThemeColor = keyof typeof Colors;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const Shadows = {
  soft: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 4,
  },
};

export const Layout = {
  borderRadius: 8,
  padding: 16,
};

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
