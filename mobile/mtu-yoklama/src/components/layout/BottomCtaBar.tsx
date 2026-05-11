import React from 'react';
import { View, Platform, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { useTheme } from '@theme/ThemeContext';

interface BottomCtaBarProps {
  children: React.ReactNode;
  variant?: 'glass' | 'solid';
  style?: StyleProp<ViewStyle>;
}

export function BottomCtaBar({ children, variant = 'glass', style }: BottomCtaBarProps) {
  const { colors, spacing, glass } = useTheme();
  const insets = useSafeAreaInsets();
  const isAndroid = Platform.OS === 'android';

  return (
    <View
      style={[
        {
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          paddingHorizontal: spacing.lg,
          paddingTop: spacing.md,
          paddingBottom: Math.max(insets.bottom, spacing.md),
          backgroundColor: variant === 'solid' || isAndroid ? colors.background.cardElevated : 'transparent',
          borderTopWidth: 1,
          borderTopColor: colors.glass.border,
        },
        style,
      ]}
    >
      {variant === 'glass' && !isAndroid && (
        <BlurView
          tint={glass.blurTint}
          intensity={28}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
        />
      )}
      <View>{children}</View>
    </View>
  );
}
