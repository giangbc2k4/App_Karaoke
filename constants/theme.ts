/**
 * Karaoke Manager admin theme
 * Light workspace, crisp white panels, navy text, blue system accents.
 */
import { Platform } from 'react-native';

export const C = {
  // Backgrounds
  white: '#ffffff',
  bg: '#f5f7fb',
  bgSoft: '#f8fafc',
  card: '#ffffff',
  sidebar: '#10192e',

  // Primary
  primary: '#2563ff',
  primaryLight: '#eef5ff',
  primaryDark: '#0f49d8',

  // Text
  text: '#071733',
  textSec: '#536987',
  textHint: '#94a3b8',
  textWhite: '#ffffff',

  // Status
  green: '#00a77f',
  greenBg: '#e9fbf5',
  orange: '#f59e0b',
  orangeBg: '#fff3d8',
  red: '#ff3868',
  redBg: '#fff0f4',
  purple: '#8b2cff',
  purpleBg: '#f5efff',

  // Borders
  border: '#dbe4f0',
  divider: '#edf1f7',

  // Shadow
  shadow: '#10213d1a',
};

export const S = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const F = {
  xs: { fontSize: 11, lineHeight: 16 } as const,
  sm: { fontSize: 13, lineHeight: 18 } as const,
  md: { fontSize: 15, lineHeight: 22 } as const,
  lg: { fontSize: 18, lineHeight: 25 } as const,
  xl: { fontSize: 24, lineHeight: 30 } as const,
  xxl: { fontSize: 30, lineHeight: 36 } as const,
};

export const R = { sm: 8, md: 10, lg: 14 } as const;

export function shadow(elevation: number = 2) {
  return Platform.select({
    ios: {
      shadowColor: '#10213d',
      shadowOffset: { width: 0, height: elevation },
      shadowOpacity: 0.08,
      shadowRadius: elevation * 2.5,
    },
    android: { elevation },
    default: {
      // @ts-ignore React Native Web style support
      boxShadow: `0 ${elevation}px ${elevation * 4}px rgba(16,33,61,0.10)`,
    },
  }) as any;
}
