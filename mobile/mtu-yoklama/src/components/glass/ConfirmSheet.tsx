import React from 'react';
import { View, Text } from 'react-native';
import { GlassSheet } from './GlassSheet';
import { GlassButton } from './GlassButton';
import { useTheme } from '@theme/ThemeContext';

interface ConfirmSheetProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  message?: string;
  confirmLabel: string;
  cancelLabel: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
}

export function ConfirmSheet({
  visible,
  onClose,
  title,
  message,
  confirmLabel,
  cancelLabel,
  destructive = false,
  loading = false,
  onConfirm,
}: ConfirmSheetProps) {
  const { colors, fontSize, fontWeight, spacing } = useTheme();

  return (
    <GlassSheet visible={visible} onClose={onClose} height={280}>
      <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm, gap: spacing.md }}>
        <Text
          style={{
            fontSize: fontSize.h3,
            fontWeight: fontWeight.bold,
            color: colors.text.primary,
            textAlign: 'center',
          }}
        >
          {title}
        </Text>
        {message && (
          <Text
            style={{
              fontSize: fontSize.bodySmall,
              color: colors.text.tertiary,
              textAlign: 'center',
            }}
          >
            {message}
          </Text>
        )}
        <View style={{ gap: spacing.sm, marginTop: spacing.sm }}>
          <GlassButton
            title={confirmLabel}
            onPress={onConfirm}
            variant={destructive ? 'danger' : 'primary'}
            size="lg"
            loading={loading}
            disabled={loading}
            fullWidth
          />
          <GlassButton
            title={cancelLabel}
            onPress={onClose}
            variant="secondary"
            size="md"
            fullWidth
          />
        </View>
      </View>
    </GlassSheet>
  );
}
