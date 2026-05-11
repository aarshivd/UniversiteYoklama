import React, { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTranslation } from 'react-i18next';
import * as Haptics from 'expo-haptics';
import { Sun, Moon, Languages, Check } from 'lucide-react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { GlassSheet } from './GlassSheet';
import { useTheme } from '@theme/ThemeContext';
import { changeLanguage, SUPPORTED_LANGUAGES, type SupportedLanguage } from '@/i18n';

const LANGUAGE_LABELS: Record<SupportedLanguage, string> = {
  tr: 'Türkçe',
  en: 'English',
  fr: 'Français',
  ar: 'العربية',
};

const LANGUAGE_CODES: Record<SupportedLanguage, string> = {
  tr: 'TR',
  en: 'EN',
  fr: 'FR',
  ar: 'AR',
};

const AnimatedView = Animated.createAnimatedComponent(View);

export function AuthQuickActions() {
  const { theme, toggleTheme, colors, glass, fontSize: fs, fontWeight: fw, spacing } = useTheme();
  const { t, i18n } = useTranslation();
  const [langOpen, setLangOpen] = useState(false);
  const rotation = useSharedValue(0);

  const iconRotateStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  const handleToggleTheme = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    rotation.value = withTiming(rotation.value + 360, { duration: 400 });
    toggleTheme();
  };

  const handleChangeLanguage = async (lang: SupportedLanguage) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await changeLanguage(lang);
    setLangOpen(false);
  };

  const buttonStyle = {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: colors.glass.backgroundMedium,
    borderWidth: 1,
    borderColor: colors.glass.border,
  };

  return (
    <>
      <View
        style={{
          flexDirection: 'row',
          gap: spacing.xs,
          alignSelf: 'flex-end',
          marginBottom: spacing.sm,
        }}
      >
        <Pressable
          onPress={() => setLangOpen(true)}
          accessibilityRole="button"
          accessibilityLabel={t('settings.language')}
          hitSlop={6}
          style={buttonStyle}
        >
          <Languages size={18} color={colors.text.secondary} />
        </Pressable>

        <Pressable
          onPress={handleToggleTheme}
          accessibilityRole="button"
          accessibilityLabel={theme === 'dark' ? t('settings.lightMode') : t('settings.darkMode')}
          hitSlop={6}
          style={buttonStyle}
        >
          <AnimatedView style={iconRotateStyle}>
            {theme === 'dark'
              ? <Moon size={18} color={colors.text.secondary} />
              : <Sun size={18} color={colors.text.secondary} />}
          </AnimatedView>
        </Pressable>
      </View>

      <GlassSheet visible={langOpen} onClose={() => setLangOpen(false)} title={t('settings.language')} height={380}>
        <View style={{ paddingHorizontal: spacing.md, paddingBottom: spacing.lg }}>
          {SUPPORTED_LANGUAGES.map((code) => {
            const isActive = i18n.language === code;
            return (
              <Pressable
                key={code}
                onPress={() => void handleChangeLanguage(code)}
                accessibilityRole="button"
                accessibilityState={{ selected: isActive }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  paddingVertical: 14,
                  paddingHorizontal: 14,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: isActive ? colors.input.focusBorder : colors.input.border,
                  backgroundColor: isActive ? colors.glass.backgroundMedium : 'transparent',
                  marginBottom: 6,
                }}
              >
                <View style={{ width: 28, alignItems: 'center' }}>
                  <Text style={{ fontSize: fs.small, fontWeight: fw.bold, color: colors.accent.gold }}>
                    {LANGUAGE_CODES[code]}
                  </Text>
                </View>
                <Text
                  style={{
                    flex: 1,
                    fontSize: 15,
                    color: colors.text.primary,
                    fontWeight: isActive ? '600' : '400',
                  }}
                >
                  {LANGUAGE_LABELS[code]}
                </Text>
                {isActive && <Check size={20} color={colors.input.focusBorder} />}
              </Pressable>
            );
          })}
        </View>
      </GlassSheet>
    </>
  );
}
