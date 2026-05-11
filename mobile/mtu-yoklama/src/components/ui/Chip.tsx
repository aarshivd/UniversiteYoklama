import React from 'react';
import { Pressable, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '@theme/ThemeContext';

interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  size?: 'sm' | 'md';
  icon?: React.ReactNode;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function Chip({
  label,
  selected = false,
  onPress,
  size = 'md',
  icon,
  disabled = false,
  style,
  testID,
}: ChipProps) {
  const { colors, fontSize, fontWeight, withOpacity } = useTheme();

  const paddingV = size === 'sm' ? 6 : 8;
  const paddingH = size === 'sm' ? 12 : 16;
  const fs = size === 'sm' ? fontSize.micro : fontSize.small;

  const bg = selected
    ? withOpacity(colors.input.focusBorder, 0.18)
    : colors.glass.background;
  const border = selected ? colors.input.focusBorder : colors.glass.border;
  const txt = selected ? colors.input.focusBorder : colors.text.secondary;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || !onPress}
      hitSlop={6}
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          paddingVertical: paddingV,
          paddingHorizontal: paddingH,
          borderRadius: 9999,
          backgroundColor: bg,
          borderWidth: 1,
          borderColor: border,
          opacity: disabled ? 0.5 : 1,
        },
        style,
      ]}
    >
      {icon && <View>{icon}</View>}
      <Text style={{ color: txt, fontSize: fs, fontWeight: fontWeight.semibold }} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}
