import React, { useEffect } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Polyline } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import Animated, {
  Easing,
  useAnimatedProps,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedPolyline = Animated.createAnimatedComponent(Polyline);

interface SuccessCheckProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  onComplete?: () => void;
}

const CIRCUMFERENCE_CIRCLE = 2 * Math.PI * 22;
const CHECKMARK_LENGTH = 28;

export function SuccessCheck({ size = 80, color = '#10B981', strokeWidth = 3, onComplete }: SuccessCheckProps) {
  const circleProgress = useSharedValue(CIRCUMFERENCE_CIRCLE);
  const checkProgress = useSharedValue(CHECKMARK_LENGTH);

  useEffect(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    circleProgress.value = withTiming(0, { duration: 500, easing: Easing.out(Easing.quad) });
    checkProgress.value = withDelay(
      400,
      withTiming(0, { duration: 300, easing: Easing.out(Easing.quad) }, () => {
        if (onComplete) {
          onComplete();
        }
      }),
    );
  }, []);

  const circleProps = useAnimatedProps(() => ({
    strokeDashoffset: circleProgress.value,
  }));

  const checkProps = useAnimatedProps(() => ({
    strokeDashoffset: checkProgress.value,
  }));

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} viewBox="0 0 50 50">
        <AnimatedCircle
          cx="25"
          cy="25"
          r="22"
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE_CIRCLE}
          animatedProps={circleProps}
          rotation="-90"
          origin="25, 25"
        />
        <AnimatedPolyline
          points="15,25 22,32 35,18"
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={CHECKMARK_LENGTH}
          animatedProps={checkProps}
        />
      </Svg>
    </View>
  );
}
