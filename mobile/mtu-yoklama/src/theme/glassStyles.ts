import { Platform, type ViewStyle } from 'react-native';
import { getColors } from './colors';
import { getShadow } from './shadows';

interface GlassStyleSet {
  card: ViewStyle;
  cardElevated: ViewStyle;
  cardInner: ViewStyle;
  cardNavy: ViewStyle;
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
  androidFallbackCardElevated: ViewStyle;
  androidFallbackInner: ViewStyle;
  androidFallbackNav: ViewStyle;
}

export function createGlassStyle(theme: 'light' | 'dark'): GlassStyleSet {
  const colors = getColors(theme);
  const isLight = theme === 'light';

  // glass-light: subtle frosted card for primary surfaces
  const card: ViewStyle = {
    backgroundColor: colors.glass.background,
    borderWidth: 1,
    borderColor: colors.glass.border,
    borderRadius: 20,
    overflow: 'hidden' as const,
    ...getShadow('card', theme),
  };

  // glass-card: deeper blur, larger radius — used for hero cards / modals
  const cardElevated: ViewStyle = {
    backgroundColor: colors.background.cardElevated,
    borderWidth: 1,
    borderColor: colors.glass.borderStrong,
    borderRadius: 24,
    overflow: 'hidden' as const,
    ...getShadow('cardElevated', theme),
  };

  // glass-inner: nested surface inside another glass card
  const cardInner: ViewStyle = {
    backgroundColor: colors.background.inner,
    borderWidth: 1,
    borderColor: colors.glass.border,
    borderRadius: 16,
    overflow: 'hidden' as const,
  };

  // glass-navy: dark accent card (works on both themes for emphasis)
  const cardNavy: ViewStyle = {
    backgroundColor: isLight ? 'rgba(38,47,89,0.92)' : 'rgba(38,47,89,0.55)',
    borderWidth: 1,
    borderColor: 'rgba(18,167,205,0.20)',
    borderRadius: 20,
    overflow: 'hidden' as const,
    ...getShadow('cardElevated', theme),
  };

  const input: ViewStyle & { fontSize: number } = {
    backgroundColor: colors.input.background,
    borderWidth: 1.5,
    borderColor: colors.input.border,
    borderRadius: 14,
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
    backgroundColor: isLight ? 'rgba(255,255,255,0.92)' : 'rgba(38,47,89,0.92)',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.glass.borderStrong,
    ...getShadow('cardElevated', theme),
  };

  const badge: ViewStyle = {
    borderRadius: 9999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  };

  // Android fallbacks (no real backdrop blur on most Android versions)
  const androidFallbackCard: ViewStyle = {
    backgroundColor: isLight ? 'rgba(255,255,255,0.94)' : 'rgba(38,47,89,0.92)',
    borderWidth: 1,
    borderColor: colors.glass.border,
    borderRadius: 20,
    ...getShadow('card', theme),
  };

  const androidFallbackCardElevated: ViewStyle = {
    backgroundColor: isLight ? 'rgba(255,255,255,0.97)' : 'rgba(38,47,89,0.96)',
    borderWidth: 1,
    borderColor: colors.glass.borderStrong,
    borderRadius: 24,
    ...getShadow('cardElevated', theme),
  };

  const androidFallbackInner: ViewStyle = {
    backgroundColor: isLight ? 'rgba(247,248,251,0.95)' : 'rgba(14,17,35,0.65)',
    borderWidth: 1,
    borderColor: colors.glass.border,
    borderRadius: 16,
  };

  const androidFallbackNav: ViewStyle = {
    backgroundColor: isLight ? 'rgba(255,255,255,0.97)' : 'rgba(14,17,35,0.96)',
    borderTopWidth: 0.5,
    borderTopColor: colors.nav.border,
    ...getShadow('floating', theme),
  };

  return {
    card,
    cardElevated,
    cardInner,
    cardNavy,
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
    androidFallbackCardElevated,
    androidFallbackInner,
    androidFallbackNav,
  };
}
