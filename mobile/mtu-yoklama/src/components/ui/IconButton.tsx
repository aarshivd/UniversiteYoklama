import React from 'react';
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useTheme } from '@theme/ThemeContext';

interface IconButtonProps {
  icon: React.ReactNode;
  onPress: () => void;
  variant?: 'ghost' | 'filled' | 'glass';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  accessibilityLabel: string;
  badge?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const SIZE_PX = { sm: 36, md: 44, lg: 52 } as const;

export function IconButton({
  icon,
  onPress,
  variant = 'ghost',
  size = 'md',
  disabled = false,
  accessibilityLabel,
  badge,
  style,
  testID,
}: IconButtonProps) {
  const { colors, withOpacity, motion } = useTheme();
  const scale = useSharedValue(1);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const onPressIn = () => {
    scale.value = withTiming(motion.press.scale, { duration: motion.duration.fast });
  };
  const onPressOut = () => {
    scale.value = withTiming(1, { duration: motion.duration.fast });
  };
  const handlePress = () => {
    Haptics.selectionAsync();
    onPress();
  };

  const dim = SIZE_PX[size];
  const bg =
    variant === 'filled'
      ? withOpacity(colors.input.focusBorder, 0.18)
      : variant === 'glass'
      ? colors.glass.background
      : 'transparent';
  const borderColor = variant === 'glass' ? colors.glass.border : 'transparent';

  return (
    <AnimatedPressable
      onPress={handlePress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      disabled={disabled}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      style={[
        animStyle,
        {
          width: dim,
          height: dim,
          borderRadius: dim / 2,
          backgroundColor: bg,
          borderWidth: variant === 'glass' ? 1 : 0,
          borderColor,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: disabled ? 0.5 : 1,
        },
        style,
      ]}
    >
      {icon}
      {badge && <View style={{ position: 'absolute', top: -2, right: -2 }}>{badge}</View>}
    </AnimatedPressable>
  );
}
