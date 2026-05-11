import React, { useEffect } from 'react';
import { type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

interface StaggerItemProps {
  index: number;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  baseDelay?: number;
}

export function StaggerItem({ index, children, style, baseDelay = 40 }: StaggerItemProps) {
  return (
    <Animated.View entering={FadeInDown.delay(index * baseDelay).springify()} style={style}>
      {children}
    </Animated.View>
  );
}
