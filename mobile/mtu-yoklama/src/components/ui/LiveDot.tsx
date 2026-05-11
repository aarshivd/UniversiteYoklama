import React, { useEffect } from 'react';
import { View, Text } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  Easing,
} from 'react-native-reanimated';
import { useTheme } from '@theme/ThemeContext';

interface LiveDotProps {
  label?: string;
  color?: string;
  size?: number;
}

export function LiveDot({ label, color, size = 8 }: LiveDotProps) {
  const { colors, fontSize, fontWeight, withOpacity } = useTheme();
  const dotColor = color ?? colors.status.error.DEFAULT;
  const pulse = useSharedValue(1);

  useEffect(() => {
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.6, { duration: 800, easing: Easing.out(Easing.ease) }),
        withTiming(1, { duration: 800, easing: Easing.in(Easing.ease) }),
      ),
      -1,
      false,
    );
  }, [pulse]);

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
    opacity: 2 - pulse.value,
  }));

  const dotEl = (
    <View style={{ width: size, height: size, justifyContent: 'center', alignItems: 'center' }}>
      <Animated.View
        style={[
          {
            position: 'absolute',
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: withOpacity(dotColor, 0.4),
          },
          ringStyle,
        ]}
      />
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: dotColor,
        }}
      />
    </View>
  );

  if (!label) return dotEl;

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      {dotEl}
      <Text
        style={{
          color: dotColor,
          fontSize: fontSize.micro,
          fontWeight: fontWeight.bold,
          letterSpacing: 0.8,
        }}
      >
        {label}
      </Text>
    </View>
  );
}
