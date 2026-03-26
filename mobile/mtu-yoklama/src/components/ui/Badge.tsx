import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '@theme/ThemeContext';

interface BadgeProps {
  text: string;
  variant?: 'success' | 'error' | 'warning' | 'info' | 'neutral';
  size?: 'sm' | 'md';
  icon?: React.ReactNode;
}

const VARIANT_STYLES = {
  success: { bg: '#D1FAE5', text: '#065F46' },
  error: { bg: '#FFE4E6', text: '#9F1239' },
  warning: { bg: '#FEF3C7', text: '#92400E' },
  info: { bg: '#DBEAFE', text: '#1E40AF' },
  neutral: { bg: '#F1F5F9', text: '#64748B' },
} as const;

export function Badge({ text, variant = 'neutral', size = 'md', icon }: BadgeProps) {
  const style = VARIANT_STYLES[variant];
  const isSm = size === 'sm';

  return (
    <View style={{
      flexDirection: 'row', alignItems: 'center', gap: 4,
      backgroundColor: style.bg,
      borderRadius: 9999,
      paddingHorizontal: isSm ? 8 : 12,
      paddingVertical: isSm ? 2 : 4,
    }}>
      {icon}
      <Text style={{ color: style.text, fontSize: isSm ? 10 : 12, fontWeight: '600' }}>
        {text}
      </Text>
    </View>
  );
}
