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

function AuroraBlob({
  colors,
  from,
  to,
  size,
  duration,
  reduce,
  opacity = 1,
}: {
  colors: readonly [string, string];
  from: { x: number; y: number };
  to: { x: number; y: number };
  size: number;
  duration: number;
  reduce: boolean;
  opacity?: number;
}) {
  const x = useSharedValue(from.x);
  const y = useSharedValue(from.y);

  useEffect(() => {
    if (reduce) {
      x.value = from.x;
      y.value = from.y;
      return;
    }
    x.value = withRepeat(
      withSequence(
        withTiming(to.x, { duration, easing: Easing.inOut(Easing.quad) }),
        withTiming(from.x, { duration, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      false,
    );
    y.value = withRepeat(
      withSequence(
        withTiming(to.y, { duration: duration * 1.2, easing: Easing.inOut(Easing.quad) }),
        withTiming(from.y, { duration: duration * 1.2, easing: Easing.inOut(Easing.quad) }),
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
        { position: 'absolute', width: size, height: size, borderRadius: size / 2, overflow: 'hidden', opacity },
        style,
      ]}
    >
      <LinearGradient
        colors={[...colors]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ flex: 1 }}
      />
    </Animated.View>
  );
}

interface Props {
  children?: React.ReactNode;
}

export function AnimatedAuroraBackground({ children }: Props) {
  const { theme, colors } = useTheme();
  const reduceRef = useRef(false);
  const [reduceMotion, setReduceMotion] = React.useState(false);

  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then((v) => {
      reduceRef.current = v;
      setReduceMotion(v);
    });
  }, []);

  const isDark = theme === 'dark';
  const blobOpacity = isDark ? 0.55 : 0.45;

  return (
    <View style={styles.container}>
      {/* Base 4-stop gradient — token-driven, matches web auth-gradient palette */}
      <LinearGradient
        colors={[...colors.background.gradient]}
        locations={[...colors.background.gradientLocations]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Top-right blob: turquoise → navy (web pattern) */}
      <AuroraBlob
        colors={colors.blob.primary}
        from={{ x: W * 0.25, y: -H * 0.18 }}
        to={{ x: W * 0.55, y: H * 0.05 }}
        size={W * 1.1}
        duration={14000}
        reduce={reduceMotion}
        opacity={blobOpacity}
      />

      {/* Bottom-left blob: orange → gold (web pattern) */}
      <AuroraBlob
        colors={colors.blob.secondary}
        from={{ x: -W * 0.45, y: H * 0.55 }}
        to={{ x: -W * 0.15, y: H * 0.35 }}
        size={W * 1.0}
        duration={17000}
        reduce={reduceMotion}
        opacity={blobOpacity * 0.85}
      />

      {/* Glass overlay smooths blob edges (iOS only — Android perf) */}
      <BlurView
        intensity={isDark ? 50 : 70}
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
});
