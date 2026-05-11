import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { AlertTriangle, ChevronRight } from 'lucide-react-native';
import { useTheme } from '@theme/ThemeContext';

interface RiskBannerProps {
  title: string;
  message: string;
  severity?: 'warning' | 'danger';
  actionLabel?: string;
  onAction?: () => void;
}

export function RiskBanner({
  title,
  message,
  severity = 'warning',
  actionLabel,
  onAction,
}: RiskBannerProps) {
  const { colors, fontSize, fontWeight, spacing, withOpacity } = useTheme();
  const accent = severity === 'danger' ? colors.status.error.DEFAULT : colors.status.warning.DEFAULT;

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: spacing.md,
        padding: spacing.md,
        borderRadius: 16,
        backgroundColor: withOpacity(accent, 0.12),
        borderWidth: 1,
        borderColor: withOpacity(accent, 0.32),
      }}
    >
      <View
        style={{
          width: 36,
          height: 36,
          borderRadius: 10,
          backgroundColor: withOpacity(accent, 0.22),
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <AlertTriangle size={18} color={accent} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: fontSize.bodySmall, fontWeight: fontWeight.bold, color: accent }}>
          {title}
        </Text>
        <Text
          style={{
            fontSize: fontSize.small,
            color: colors.text.secondary,
            marginTop: 2,
          }}
        >
          {message}
        </Text>
        {actionLabel && onAction && (
          <Pressable
            onPress={onAction}
            hitSlop={6}
            style={{ flexDirection: 'row', alignItems: 'center', marginTop: spacing.sm, gap: 2 }}
          >
            <Text
              style={{
                fontSize: fontSize.small,
                fontWeight: fontWeight.semibold,
                color: accent,
              }}
            >
              {actionLabel}
            </Text>
            <ChevronRight size={14} color={accent} />
          </Pressable>
        )}
      </View>
    </View>
  );
}
