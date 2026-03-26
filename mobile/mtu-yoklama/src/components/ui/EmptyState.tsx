import React from 'react';
import { View, Text } from 'react-native';
import { GlassCard } from '@components/glass/GlassCard';
import { GlassButton } from '@components/glass/GlassButton';
import { useTheme } from '@theme/ThemeContext';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ icon, title, description, actionLabel, onAction }: EmptyStateProps) {
  const { colors, fontSize: fs, fontWeight: fw } = useTheme();

  return (
    <GlassCard padding={32}>
      <View style={{ alignItems: 'center' }}>
        <View style={{ opacity: 0.6, marginBottom: 16 }}>{icon}</View>
        <Text style={{ fontSize: fs.h3, fontWeight: fw.semibold, color: colors.text.primary, textAlign: 'center', marginBottom: 8 }}>
          {title}
        </Text>
        <Text style={{ fontSize: fs.caption, color: colors.text.tertiary, textAlign: 'center', lineHeight: 20, marginBottom: actionLabel ? 20 : 0 }}>
          {description}
        </Text>
        {actionLabel && onAction && (
          <GlassButton title={actionLabel} onPress={onAction} variant="secondary" size="sm" />
        )}
      </View>
    </GlassCard>
  );
}
