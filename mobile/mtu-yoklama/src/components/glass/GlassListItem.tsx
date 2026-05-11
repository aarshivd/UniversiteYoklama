import React from 'react';
import { Pressable, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useTheme } from '@theme/ThemeContext';

interface GlassListItemProps {
  title: string;
  subtitle?: string;
  left?: React.ReactNode;
  right?: React.ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function GlassListItem({ title, subtitle, left, right, onPress, style, testID }: GlassListItemProps) {
  const { colors, fontSize: fs, fontWeight: fw } = useTheme();
  const scale = useSharedValue(1);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const container: ViewStyle = {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: colors.glass.background,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.glass.border,
  };

  if (!onPress) {
    return (
      <View style={[container, style as ViewStyle]} testID={testID}>
        {left && <View>{left}</View>}
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: fs.bodySmall, fontWeight: fw.medium, color: colors.text.primary, letterSpacing: -0.2 }} numberOfLines={1}>{title}</Text>
          {subtitle && <Text style={{ fontSize: fs.caption, color: colors.text.tertiary, marginTop: 2 }} numberOfLines={2}>{subtitle}</Text>}
        </View>
        {right && <View>{right}</View>}
      </View>
    );
  }

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={() => { scale.value = withTiming(0.98, { duration: 80 }); }}
      onPressOut={() => { scale.value = withTiming(1, { duration: 100 }); }}
      style={[container, animStyle, style as ViewStyle]}
      accessibilityRole="button"
      testID={testID}
    >
      {left && <View>{left}</View>}
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: fs.bodySmall, fontWeight: fw.medium, color: colors.text.primary, letterSpacing: -0.2 }} numberOfLines={1}>{title}</Text>
        {subtitle && <Text style={{ fontSize: fs.caption, color: colors.text.tertiary, marginTop: 2 }} numberOfLines={2}>{subtitle}</Text>}
      </View>
      {right && <View>{right}</View>}
    </AnimatedPressable>
  );
}
