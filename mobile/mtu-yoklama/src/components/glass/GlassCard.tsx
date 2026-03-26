import React from 'react';
import { Pressable, View, Platform, type StyleProp, type ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useTheme } from '@theme/ThemeContext';
import { hitSlop as defaultHitSlop, cardPadding } from '@theme/spacing';

interface GlassCardProps {
  children: React.ReactNode;
  variant?: 'default' | 'elevated' | 'outlined';
  style?: StyleProp<ViewStyle>;
  padding?: number;
  onPress?: () => void;
  animated?: boolean;
  testID?: string;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function GlassCard({
  children,
  variant = 'default',
  style,
  padding = cardPadding,
  onPress,
  animated = true,
  testID,
}: GlassCardProps) {
  const { glass, colors } = useTheme();
  const scale = useSharedValue(1);

  const cardStyle = variant === 'elevated' ? glass.cardElevated : glass.card;
  const isAndroid = Platform.OS === 'android';
  const fallbackStyle = isAndroid ? glass.androidFallbackCard : null;

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    if (onPress && animated) {
      scale.value = withTiming(0.97, { duration: 100 });
    }
  };

  const handlePressOut = () => {
    if (onPress && animated) {
      scale.value = withTiming(1, { duration: 100 });
    }
  };

  const containerStyle: ViewStyle = {
    ...(isAndroid ? fallbackStyle : cardStyle),
    ...(variant === 'outlined' && {
      backgroundColor: 'transparent',
      borderWidth: 1.5,
      borderColor: colors.glass.border,
    }),
  };

  const content = (
    <View style={{ padding }} testID={testID}>
      {children}
    </View>
  );

  if (onPress) {
    return (
      <AnimatedPressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        hitSlop={defaultHitSlop}
        style={[containerStyle, animStyle, style]}
        accessibilityRole="button"
      >
        {!isAndroid && (
          <BlurView
            intensity={glass.blurIntensity}
            tint={glass.blurTint}
            style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
          />
        )}
        {content}
      </AnimatedPressable>
    );
  }

  return (
    <View style={[containerStyle, style]}>
      {!isAndroid && (
        <BlurView
          intensity={glass.blurIntensity}
          tint={glass.blurTint}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
        />
      )}
      {content}
    </View>
  );
}
