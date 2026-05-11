import React, { useEffect, useRef } from 'react';
import { AccessibilityInfo, Dimensions, StyleSheet, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '@theme/ThemeContext';

const { width: W, height: H } = Dimensions.get('window');

interface OrbConfig {
  size: number;
  color: string;
  initialX: number;
  initialY: number;
  targetX: number;
  targetY: number;
  duration: number;
}

function Orb({ config, reduce }: { config: OrbConfig; reduce: boolean }) {
  const x = useSharedValue(config.initialX);
  const y = useSharedValue(config.initialY);

  useEffect(() => {
    if (reduce) {
      x.value = config.initialX;
      y.value = config.initialY;
      return;
    }
    x.value = withRepeat(
      withSequence(
        withTiming(config.targetX, { duration: config.duration, easing: Easing.inOut(Easing.sin) }),
        withTiming(config.initialX, { duration: config.duration, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    );
    y.value = withRepeat(
      withSequence(
        withTiming(config.targetY, { duration: config.duration * 1.3, easing: Easing.inOut(Easing.sin) }),
        withTiming(config.initialY, { duration: config.duration * 1.3, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    );
  }, [reduce]);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { translateY: y.value }],
  }));

  return (
    <Animated.View
      style={[
        styles.orb,
        { width: config.size, height: config.size, backgroundColor: config.color, borderRadius: config.size / 2 },
        style,
      ]}
    />
  );
}

interface Props {
  children?: React.ReactNode;
}

export function AnimatedMeshBackground({ children }: Props) {
  const { theme, colors } = useTheme();
  const reduceRef = useRef(false);

  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then((v) => {
      reduceRef.current = v;
    });
  }, []);

  const isDark = theme === 'dark';
  const baseColors = isDark
    ? (['#0F172A', '#1E293B', '#262F59'] as const)
    : (['#F8FAFC', '#EEF2FF', '#E0E7FF'] as const);

  const orbs: OrbConfig[] = isDark
    ? [
        { size: 220, color: 'rgba(18,167,205,0.25)', initialX: -60, initialY: 80, targetX: 40, targetY: -20, duration: 14000 },
        { size: 180, color: 'rgba(185,156,113,0.20)', initialX: W - 100, initialY: H * 0.3, targetX: W - 160, targetY: H * 0.5, duration: 18000 },
        { size: 200, color: 'rgba(38,47,89,0.60)', initialX: W * 0.3, initialY: H * 0.7, targetX: W * 0.5, targetY: H * 0.6, duration: 16000 },
      ]
    : [
        { size: 200, color: 'rgba(18,167,205,0.12)', initialX: -50, initialY: 100, targetX: 60, targetY: 0, duration: 14000 },
        { size: 160, color: 'rgba(185,156,113,0.10)', initialX: W - 80, initialY: H * 0.25, targetX: W - 150, targetY: H * 0.45, duration: 18000 },
        { size: 180, color: 'rgba(239,127,26,0.07)', initialX: W * 0.25, initialY: H * 0.65, targetX: W * 0.45, targetY: H * 0.55, duration: 16000 },
      ];

  return (
    <View style={styles.container}>
      <LinearGradient colors={baseColors} locations={[0, 0.5, 1]} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={StyleSheet.absoluteFill} />
      {orbs.map((orb, i) => (
        <Orb key={i} config={orb} reduce={reduceRef.current} />
      ))}
      <BlurView
        intensity={isDark ? 20 : 40}
        tint={colors.glass.tint}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: 'hidden',
  },
  orb: {
    position: 'absolute',
  },
});
