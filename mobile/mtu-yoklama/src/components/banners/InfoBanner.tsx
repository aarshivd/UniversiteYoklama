import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { Info, ChevronRight } from 'lucide-react-native';
import { useTheme } from '@theme/ThemeContext';

interface InfoBannerProps {
  title?: string;
  message: string;
  icon?: React.ReactNode;
  actionLabel?: string;
  onAction?: () => void;
}

export function InfoBanner({ title, message, icon, actionLabel, onAction }: InfoBannerProps) {
  const { colors, fontSize, fontWeight, spacing, withOpacity } = useTheme();
  const accent = colors.status.info.DEFAULT;

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: spacing.md,
        padding: spacing.md,
        borderRadius: 16,
        backgroundColor: withOpacity(accent, 0.10),
        borderWidth: 1,
        borderColor: withOpacity(accent, 0.28),
      }}
    >
      <View
        style={{
          width: 36,
          height: 36,
          borderRadius: 10,
          backgroundColor: withOpacity(accent, 0.20),
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {icon ?? <Info size={18} color={accent} />}
      </View>
      <View style={{ flex: 1 }}>
        {title && (
          <Text style={{ fontSize: fontSize.bodySmall, fontWeight: fontWeight.bold, color: accent }}>
            {title}
          </Text>
        )}
        <Text
          style={{
            fontSize: fontSize.small,
            color: colors.text.secondary,
            marginTop: title ? 2 : 0,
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
