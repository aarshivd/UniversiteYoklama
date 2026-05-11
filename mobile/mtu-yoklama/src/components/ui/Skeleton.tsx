import React, { useEffect } from 'react';
import { View, type ViewStyle, type StyleProp } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  interpolate,
  Easing,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '@theme/ThemeContext';

const AnimatedLinearGradient = Animated.createAnimatedComponent(LinearGradient);

interface SkeletonProps {
  width?: number | string;
  height?: number;
  variant?: 'rect' | 'circle' | 'text';
  style?: StyleProp<ViewStyle>;
}

export function Skeleton({ width = '100%', height = 16, variant = 'rect', style }: SkeletonProps) {
  const { colors, radius, withOpacity } = useTheme();
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withRepeat(
      withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.ease) }),
      -1,
      false,
    );
  }, [progress]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: interpolate(progress.value, [0, 1], [-200, 200]) }],
  }));

  const baseColor = withOpacity(colors.text.placeholder, 0.18);
  const highlight = withOpacity(colors.text.placeholder, 0.05);
  const r = variant === 'circle' ? 9999 : variant === 'text' ? radius.sm : radius.md;
  const h = variant === 'text' ? 14 : height;

  return (
    <View
      style={[
        {
          width: width as number,
          height: h,
          borderRadius: r,
          backgroundColor: baseColor,
          overflow: 'hidden',
        },
        style,
      ]}
    >
      <AnimatedLinearGradient
        colors={[highlight, baseColor, highlight] as unknown as readonly [string, string, ...string[]]}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={[{ width: 240, height: '100%' }, animStyle]}
      />
    </View>
  );
}
