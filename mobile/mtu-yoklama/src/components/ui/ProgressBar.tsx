import React, { useEffect } from 'react';
import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { useAnimatedStyle, useSharedValue, withTiming, Easing } from 'react-native-reanimated';
import { useTheme } from '@theme/ThemeContext';
import { universityColors } from '@theme/colors';

interface ProgressBarProps {
  progress: number;
  color?: string;
  height?: number;
  animated?: boolean;
}

const AnimatedLinearGradient = Animated.createAnimatedComponent(LinearGradient);

export function ProgressBar({ progress, height = 8, animated = true }: ProgressBarProps) {
  const { colors } = useTheme();
  const width = useSharedValue(0);
  const clampedProgress = Math.min(100, Math.max(0, progress));

  useEffect(() => {
    if (animated) {
      width.value = withTiming(clampedProgress, { duration: 500, easing: Easing.out(Easing.cubic) });
    } else {
      width.value = clampedProgress;
    }
  }, [clampedProgress, animated]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${width.value}%` as unknown as number,
  }));

  return (
    <View style={{
      height, borderRadius: height / 2,
      backgroundColor: colors.glass.border,
      overflow: 'hidden',
    }}>
      <AnimatedLinearGradient
        colors={[universityColors.turquoise, '#10B981']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={[{ height: '100%', borderRadius: height / 2 }, fillStyle]}
      />
    </View>
  );
}
