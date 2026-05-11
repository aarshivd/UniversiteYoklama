import React from 'react';
import { View, Text, Pressable } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { useTheme } from '@theme/ThemeContext';

interface QrSurfaceProps {
  data: string;
  sessionCode?: string;
  size?: number;
  caption?: string;
  onPress?: () => void;
}

export function QrSurface({ data, sessionCode, size = 220, caption, onPress }: QrSurfaceProps) {
  const { colors, fontSize, fontWeight, spacing } = useTheme();
  const Wrap = onPress ? Pressable : View;

  return (
    <Wrap
      onPress={onPress as () => void}
      style={{
        backgroundColor: '#FFFFFF',
        borderRadius: 24,
        padding: spacing.lg,
        alignItems: 'center',
        gap: spacing.md,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.12,
        shadowRadius: 16,
        elevation: 6,
      }}
    >
      <QRCode value={data} size={size} backgroundColor="#FFFFFF" color="#0E1123" />
      {sessionCode && (
        <Text
          style={{
            fontSize: 22,
            fontWeight: fontWeight.bold,
            letterSpacing: 6,
            color: '#0E1123',
            fontVariant: ['tabular-nums'],
          }}
        >
          {sessionCode}
        </Text>
      )}
      {caption && (
        <Text style={{ fontSize: fontSize.small, color: '#727271', textAlign: 'center' }}>
          {caption}
        </Text>
      )}
    </Wrap>
  );
}
