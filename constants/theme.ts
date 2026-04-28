/**
 * Clean POS Theme — KiotViet style
 * White background, blue primary, clean shadows, readable text
 */
import { Platform } from 'react-native';

export const C = {
  // Backgrounds
  white: '#ffffff',
  bg: '#f4f6f8',        // light gray background
  card: '#ffffff',

  // Primary — professional blue
  primary: '#1a73e8',
  primaryLight: '#e8f0fe',
  primaryDark: '#1557b0',

  // Text
  text: '#1a1a2e',       // near-black, very readable
  textSec: '#5f6368',    // secondary gray
  textHint: '#9aa0a6',   // hint/placeholder
  textWhite: '#ffffff',

  // Status
  green: '#0d904f',
  greenBg: '#e6f4ea',
  orange: '#e37400',
  orangeBg: '#fef7e0',
  red: '#d93025',
  redBg: '#fce8e6',

  // Borders
  border: '#dadce0',
  divider: '#e8eaed',

  // Shadow
  shadow: '#00000015',
};

export const S = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const F = {
  xs: { fontSize: 11, lineHeight: 16 } as const,
  sm: { fontSize: 13, lineHeight: 18 } as const,
  md: { fontSize: 15, lineHeight: 22 } as const,
  lg: { fontSize: 17, lineHeight: 24 } as const,
  xl: { fontSize: 22, lineHeight: 28 } as const,
  xxl: { fontSize: 28, lineHeight: 34 } as const,
};

export const R = { sm: 8, md: 12, lg: 16 } as const;

export function shadow(elevation: number = 2) {
  return Platform.select({
    ios: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: elevation },
      shadowOpacity: 0.08,
      shadowRadius: elevation * 2,
    },
    android: { elevation },
    default: {
      // @ts-ignore
      boxShadow: `0 ${elevation}px ${elevation * 3}px rgba(0,0,0,0.08)`,
    },
  }) as any;
}
