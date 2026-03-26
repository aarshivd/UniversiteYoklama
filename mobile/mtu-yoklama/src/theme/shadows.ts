import { Platform, type ViewStyle } from 'react-native';

interface ThemedShadow {
  light: ViewStyle;
  dark: ViewStyle;
}

const createShadow = (
  lightColor: string, lightOffset: { width: number; height: number }, lightOpacity: number, lightRadius: number, lightElevation: number,
  darkColor: string, darkOffset: { width: number; height: number }, darkOpacity: number, darkRadius: number, darkElevation: number,
): ThemedShadow => ({
  light: Platform.select({
    ios: { shadowColor: lightColor, shadowOffset: lightOffset, shadowOpacity: lightOpacity, shadowRadius: lightRadius },
    android: { elevation: lightElevation },
  }) as ViewStyle,
  dark: Platform.select({
    ios: { shadowColor: darkColor, shadowOffset: darkOffset, shadowOpacity: darkOpacity, shadowRadius: darkRadius },
    android: { elevation: darkElevation },
  }) as ViewStyle,
});

export const shadows = {
  card: createShadow(
    '#64748B', { width: 0, height: 4 }, 0.08, 12, 4,
    '#000000', { width: 0, height: 6 }, 0.30, 16, 8,
  ),
  cardElevated: createShadow(
    '#64748B', { width: 0, height: 8 }, 0.15, 24, 12,
    '#000000', { width: 0, height: 10 }, 0.40, 24, 16,
  ),
  button: createShadow(
    '#262F59', { width: 0, height: 4 }, 0.20, 8, 4,
    '#12A7CD', { width: 0, height: 4 }, 0.30, 12, 6,
  ),
  floating: createShadow(
    '#64748B', { width: 0, height: 10 }, 0.15, 30, 15,
    '#000000', { width: 0, height: 12 }, 0.50, 30, 20,
  ),
  subtle: createShadow(
    '#64748B', { width: 0, height: 2 }, 0.05, 4, 2,
    '#000000', { width: 0, height: 2 }, 0.15, 4, 2,
  ),
} as const;

export type ShadowName = keyof typeof shadows;

export function getShadow(name: ShadowName, theme: 'light' | 'dark'): ViewStyle {
  return shadows[name][theme];
}
