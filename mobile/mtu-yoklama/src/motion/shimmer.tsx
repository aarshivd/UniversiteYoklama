import React, { useEffect } from 'react';
import { Dimensions, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '@theme/ThemeContext';

const { width: W } = Dimensions.get('window');

interface ShimmerProps {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
}

export function Shimmer({ width = '100%', height = 20, borderRadius = 8, style }: ShimmerProps) {
  const { theme } = useTheme();
  const translateX = useSharedValue(-W);

  useEffect(() => {
    translateX.value = withRepeat(
      withTiming(W, { duration: 1200, easing: Easing.linear }),
      -1,
      false,
    );
  }, []);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const baseColor = theme === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)';
  const shimmerColor = theme === 'dark' ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.7)';

  return (
    <View
      style={[
        { width: width as number, height, borderRadius, backgroundColor: baseColor, overflow: 'hidden' },
        style as ViewStyle,
      ]}
    >
      <Animated.View style={[StyleSheet.absoluteFill, animStyle]}>
        <LinearGradient
          colors={[baseColor, shimmerColor, baseColor]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={{ flex: 1 }}
        />
      </Animated.View>
    </View>
  );
}

export function ShimmerCard({ lines = 3, style }: { lines?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View
      style={[
        {
          padding: 16,
          borderRadius: 16,
          gap: 10,
          backgroundColor: 'rgba(255,255,255,0.06)',
        },
        style as ViewStyle,
      ]}
    >
      <Shimmer width="60%" height={16} borderRadius={6} />
      {Array.from({ length: lines - 1 }).map((_, i) => (
        <Shimmer key={i} width={i % 2 === 0 ? '100%' : '80%'} height={12} borderRadius={6} />
      ))}
    </View>
  );
}
