import { Platform, type ViewStyle, type TextStyle } from 'react-native';
import { getColors, type ThemeColors } from './colors';
import { getShadow } from './shadows';

interface GlassStyleSet {
  card: ViewStyle;
  cardElevated: ViewStyle;
  input: ViewStyle & { fontSize: number };
  inputFocused: ViewStyle;
  inputError: ViewStyle;
  button: ViewStyle;
  nav: ViewStyle;
  modal: ViewStyle;
  badge: ViewStyle;
  blurIntensity: number;
  blurTint: 'light' | 'dark';
  androidFallbackCard: ViewStyle;
  androidFallbackNav: ViewStyle;
}

export function createGlassStyle(theme: 'light' | 'dark'): GlassStyleSet {
  const colors = getColors(theme);
  const isLight = theme === 'light';

  const card: ViewStyle = {
    backgroundColor: colors.glass.background,
    borderWidth: 1,
    borderColor: colors.glass.border,
    borderRadius: 20,
    overflow: 'hidden' as const,
    ...getShadow('card', theme),
  };

  const cardElevated: ViewStyle = {
    backgroundColor: colors.background.cardElevated,
    borderWidth: 1,
    borderColor: colors.glass.border,
    borderRadius: 20,
    overflow: 'hidden' as const,
    ...getShadow('cardElevated', theme),
  };

  const input: ViewStyle & { fontSize: number } = {
    backgroundColor: colors.input.background,
    borderWidth: 1.5,
    borderColor: colors.input.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
  };

  const inputFocused: ViewStyle = {
    borderColor: colors.input.focusBorder,
    ...(Platform.OS === 'ios'
      ? {
          shadowColor: colors.input.focusBorder,
          shadowOffset: { width: 0, height: 0 },
          shadowOpacity: colors.input.focusShadowOpacity,
          shadowRadius: 8,
        }
      : { elevation: 3 }),
  };

  const inputError: ViewStyle = {
    borderColor: colors.status.error.DEFAULT,
    ...(Platform.OS === 'ios'
      ? {
          shadowColor: colors.status.error.DEFAULT,
          shadowOffset: { width: 0, height: 0 },
          shadowOpacity: 0.15,
          shadowRadius: 4,
        }
      : { elevation: 2 }),
  };

  const button: ViewStyle = {
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 24,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  };

  const nav: ViewStyle = {
    backgroundColor: colors.nav.background,
    borderTopWidth: 0.5,
    borderTopColor: colors.nav.border,
    ...getShadow('floating', theme),
  };

  const modal: ViewStyle = {
    backgroundColor: isLight ? 'rgba(255,255,255,0.92)' : 'rgba(30,41,59,0.95)',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.glass.border,
    ...getShadow('cardElevated', theme),
  };

  const badge: ViewStyle = {
    borderRadius: 9999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  };

  const androidFallbackCard: ViewStyle = {
    backgroundColor: isLight ? 'rgba(255,255,255,0.92)' : 'rgba(30,41,59,0.92)',
    borderWidth: 1,
    borderColor: colors.glass.border,
    borderRadius: 20,
    ...getShadow('card', theme),
  };

  const androidFallbackNav: ViewStyle = {
    backgroundColor: isLight ? 'rgba(255,255,255,0.95)' : 'rgba(15,23,42,0.95)',
    borderTopWidth: 0.5,
    borderTopColor: colors.nav.border,
    ...getShadow('floating', theme),
  };

  return {
    card,
    cardElevated,
    input,
    inputFocused,
    inputError,
    button,
    nav,
    modal,
    badge,
    blurIntensity: colors.glass.blur,
    blurTint: colors.glass.tint,
    androidFallbackCard,
    androidFallbackNav,
  };
}
