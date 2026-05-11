import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { useTheme } from '@theme/ThemeContext';

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: React.ReactNode;
}

export function SectionHeader({ title, subtitle, actionLabel, onAction, icon }: SectionHeaderProps) {
  const { colors, fontSize, fontWeight, spacing } = useTheme();

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: spacing.md,
        gap: spacing.sm,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flex: 1 }}>
        {icon}
        <View style={{ flex: 1 }}>
          <Text
            style={{ fontSize: fontSize.body, fontWeight: fontWeight.bold, color: colors.text.primary }}
            numberOfLines={1}
          >
            {title}
          </Text>
          {subtitle && (
            <Text
              style={{ fontSize: fontSize.small, color: colors.text.tertiary, marginTop: 2 }}
              numberOfLines={1}
            >
              {subtitle}
            </Text>
          )}
        </View>
      </View>
      {actionLabel && onAction && (
        <Pressable
          onPress={onAction}
          hitSlop={8}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}
          accessibilityRole="button"
        >
          <Text
            style={{
              fontSize: fontSize.small,
              fontWeight: fontWeight.semibold,
              color: colors.input.focusBorder,
            }}
          >
            {actionLabel}
          </Text>
          <ChevronRight size={16} color={colors.input.focusBorder} />
        </Pressable>
      )}
    </View>
  );
}
