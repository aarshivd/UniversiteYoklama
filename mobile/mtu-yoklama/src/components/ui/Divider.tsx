import React from 'react';
import { View, Text, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '@theme/ThemeContext';

interface DividerProps {
  label?: string;
  vertical?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Divider({ label, vertical = false, style }: DividerProps) {
  const { colors, fontSize, fontWeight, spacing } = useTheme();

  if (vertical) {
    return (
      <View
        style={[
          { width: 1, alignSelf: 'stretch', backgroundColor: colors.glass.border },
          style,
        ]}
      />
    );
  }

  if (label) {
    return (
      <View style={[{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }, style]}>
        <View style={{ flex: 1, height: 1, backgroundColor: colors.glass.border }} />
        <Text
          style={{
            color: colors.text.tertiary,
            fontSize: fontSize.micro,
            fontWeight: fontWeight.medium,
            letterSpacing: 1,
            textTransform: 'uppercase',
          }}
        >
          {label}
        </Text>
        <View style={{ flex: 1, height: 1, backgroundColor: colors.glass.border }} />
      </View>
    );
  }

  return <View style={[{ height: 1, backgroundColor: colors.glass.border }, style]} />;
}
