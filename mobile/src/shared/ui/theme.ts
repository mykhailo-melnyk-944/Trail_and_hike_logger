import type { TextStyle } from 'react-native';

export const colors = {
  primary: '#2F6B4F',
  onPrimary: '#FFFFFF',
  // Darker than the icon's orange so white text and icons on it stay readable.
  accent: '#D9731A',
  // Orange for warning text: accent itself is only 3:1 on the background, too faint for text.
  warning: '#8F4409',
  background: '#F7F5F0',
  surface: '#FFFFFF',
  text: '#1D2420',
  // 7:1 on the background (WCAG AAA), so it stays readable outdoors in the sun.
  textMuted: '#4A5550',
  border: '#DDD8CE',
  danger: '#B3261E',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 20,
};

// No fontFamily: the system font (Roboto on Android) is used, so no font files are bundled.
export const typography = {
  title: { fontSize: 28, lineHeight: 34, fontWeight: '700' },
  heading: { fontSize: 20, lineHeight: 26, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 22, fontWeight: '400' },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '400' },
} satisfies Record<string, TextStyle>;
