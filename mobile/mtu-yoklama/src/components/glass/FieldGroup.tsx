import React from 'react';
import { View, Text } from 'react-native';
import { GlassCard } from './GlassCard';
import { useTheme } from '@theme/ThemeContext';

interface FieldGroupProps {
  title?: string;
  description?: string;
  children: React.ReactNode;
}

export function FieldGroup({ title, description, children }: FieldGroupProps) {
  const { colors, fontSize, fontWeight, spacing } = useTheme();

  return (
    <GlassCard variant="elevated" padding={spacing.lg}>
      {title && (
        <Text
          style={{
            fontSize: fontSize.bodySmall,
            fontWeight: fontWeight.bold,
            color: colors.text.primary,
            marginBottom: description ? 4 : spacing.md,
            letterSpacing: 0.2,
            textTransform: 'uppercase',
          }}
        >
          {title}
        </Text>
      )}
      {description && (
        <Text
          style={{
            fontSize: fontSize.small,
            color: colors.text.tertiary,
            marginBottom: spacing.md,
          }}
        >
          {description}
        </Text>
      )}
      <View>{children}</View>
    </GlassCard>
  );
}
