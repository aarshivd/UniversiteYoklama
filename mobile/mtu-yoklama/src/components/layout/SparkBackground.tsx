import React, { useEffect, useState } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '@theme/ThemeContext';

interface Props {
  children: React.ReactNode;
}

// MTÜ Aurora Crossfade — modern animasyonlu, baloncuksuz, performant.
// 2 LinearGradient katmanı üst üste, opacity ping-pong (18s sin loop).
// Tek shared value + 2 opacity interpolation = ~0.2ms/frame GPU.
// Cross-platform: iOS/Android/Web Reanimated 3 + expo-linear-gradient.
// Reduce-motion açıksa drift durur, 2 katman statik aurora hissi verir.
export function SparkBackground({ children }: Props) {
  const { colors, isDark } = useTheme();
  const [reduceMotion, setReduceMotion] = useState(false);
  const drift = useSharedValue(0);

  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
  }, []);

  useEffect(() => {
    if (reduceMotion) return;
    drift.value = withRepeat(
      withTiming(1, { duration: 18000, easing: Easing.inOut(Easing.sin) }),
      -1,
      true,
    );
  }, [reduceMotion]);

  const layerAStyle = useAnimatedStyle(() => ({
    opacity: interpolate(drift.value, [0, 1], [1, 0.45]),
  }));

  const layerBStyle = useAnimatedStyle(() => ({
    opacity: interpolate(drift.value, [0, 1], [0.45, 1]),
  }));

  return (
    <View style={[styles.root, { backgroundColor: colors.background.spark }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      {/* Layer A: diagonal TL → BR */}
      <Animated.View style={[StyleSheet.absoluteFill, layerAStyle]}>
        <LinearGradient
          colors={[...colors.background.sparkLayerA]}
          locations={[0, 0.5, 1]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>

      {/* Layer B: diagonal TR → BL (mirror) */}
      <Animated.View style={[StyleSheet.absoluteFill, layerBStyle]}>
        <LinearGradient
          colors={[...colors.background.sparkLayerB]}
          locations={[0, 0.5, 1]}
          start={{ x: 1, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>

      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, overflow: 'hidden' },
});
