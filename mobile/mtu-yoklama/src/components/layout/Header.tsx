import React from 'react';
import { View, Text, Pressable, Platform, Image } from 'react-native';
import { BlurView } from 'expo-blur';
import { ChevronLeft } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '@theme/ThemeContext';
import { hitSlop } from '@theme/spacing';

interface HeaderProps {
  title: string;
  showBack?: boolean;
  showLogo?: boolean;
  rightAction?: { icon: React.ReactNode; onPress: () => void; label: string };
  variant?: 'transparent' | 'glass';
  subtitle?: string;
  /**
   * Custom handler for the top-left back arrow. When provided, replaces the default
   * `navigation.goBack()` behavior. Useful for multi-step flows where the back arrow
   * should decrement an internal step instead of leaving the screen.
   */
  onBack?: () => void;
}

export function Header({
  title,
  showBack = false,
  showLogo = false,
  rightAction,
  variant = 'transparent',
  subtitle,
  onBack,
}: HeaderProps) {
  const navigation = useNavigation();
  const { colors, glass, fontSize: fs, fontWeight: fw } = useTheme();
  const isAndroid = Platform.OS === 'android';
  const isGlass = variant === 'glass';

  const containerStyle = {
    height: 56,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    paddingHorizontal: 16,
    ...(isGlass && !isAndroid && {
      backgroundColor: colors.nav.background,
      borderBottomWidth: 0.5,
      borderBottomColor: colors.nav.border,
      overflow: 'hidden' as const,
    }),
    ...(isGlass && isAndroid && glass.androidFallbackNav),
  };

  return (
    <View style={containerStyle}>
      {isGlass && !isAndroid && (
        <BlurView
          intensity={glass.blurIntensity}
          tint={glass.blurTint}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
        />
      )}

      <View style={{ width: 40, alignItems: 'flex-start' }}>
        {showBack && (
          <Pressable
            onPress={onBack ?? (() => navigation.goBack())}
            hitSlop={hitSlop}
            accessibilityRole="button"
            accessibilityLabel="Geri"
          >
            <ChevronLeft size={28} color={colors.text.primary} />
          </Pressable>
        )}
        {showLogo && !showBack && (
          <Image
            source={require('@assets/images/mtu-logo.png')}
            style={{ width: 28, height: 28 }}
            resizeMode="contain"
          />
        )}
      </View>

      <View style={{ flex: 1, alignItems: 'center' }}>
        <Text style={{ fontSize: fs.h3, fontWeight: fw.semibold, color: colors.text.primary }} numberOfLines={1}>
          {title}
        </Text>
        {subtitle && (
          <Text style={{ fontSize: fs.caption, color: colors.text.tertiary, marginTop: 2 }} numberOfLines={1}>
            {subtitle}
          </Text>
        )}
      </View>

      <View style={{ width: 40, alignItems: 'flex-end' }}>
        {rightAction && (
          <Pressable
            onPress={rightAction.onPress}
            hitSlop={hitSlop}
            accessibilityRole="button"
            accessibilityLabel={rightAction.label}
          >
            {rightAction.icon}
          </Pressable>
        )}
      </View>
    </View>
  );
}
