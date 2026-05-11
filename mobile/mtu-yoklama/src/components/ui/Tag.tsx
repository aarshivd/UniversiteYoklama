import React from 'react';
import { View, Text, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '@theme/ThemeContext';

type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger' | 'accent';

interface TagProps {
  label: string;
  tone?: Tone;
  variant?: 'solid' | 'soft' | 'outline';
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function Tag({ label, tone = 'neutral', variant = 'soft', icon, style }: TagProps) {
  const { colors, fontSize, fontWeight, withOpacity } = useTheme();

  const baseColor = (() => {
    switch (tone) {
      case 'info':
        return colors.status.info.DEFAULT;
      case 'success':
        return colors.status.success.DEFAULT;
      case 'warning':
        return colors.status.warning.DEFAULT;
      case 'danger':
        return colors.status.error.DEFAULT;
      case 'accent':
        return colors.text.accent;
      default:
        return colors.text.tertiary;
    }
  })();

  const bg =
    variant === 'solid'
      ? baseColor
      : variant === 'soft'
      ? withOpacity(baseColor, 0.14)
      : 'transparent';
  const border = variant === 'outline' ? baseColor : 'transparent';
  const txt = variant === 'solid' ? '#FFFFFF' : baseColor;

  return (
    <View
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 4,
          paddingHorizontal: 10,
          paddingVertical: 4,
          borderRadius: 9999,
          backgroundColor: bg,
          borderWidth: variant === 'outline' ? 1 : 0,
          borderColor: border,
          alignSelf: 'flex-start',
        },
        style,
      ]}
    >
      {icon}
      <Text
        style={{
          color: txt,
          fontSize: fontSize.micro,
          fontWeight: fontWeight.semibold,
          letterSpacing: 0.2,
        }}
        numberOfLines={1}
      >
        {label}
      </Text>
    </View>
  );
}
