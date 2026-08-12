import React from 'react';
import { View, Text } from 'react-native';
import { Clock, MapPin, QrCode } from 'lucide-react-native';
import { GlassCard } from '@components/glass/GlassCard';
import { GlassButton } from '@components/glass/GlassButton';
import { Tag } from '@components/ui/Tag';
import { LiveDot } from '@components/ui/LiveDot';
import { useTheme } from '@theme/ThemeContext';

interface SessionCardProps {
  courseCode: string;
  courseName: string;
  classroom?: string;
  startTime: string;
  endTime?: string;
  status?: 'live' | 'ready' | 'upcoming' | 'past';
  ctaLabel?: string;
  onCtaPress?: () => void;
  onPress?: () => void;
}

export function SessionCard({
  courseCode,
  courseName,
  classroom,
  startTime,
  endTime,
  status = 'upcoming',
  ctaLabel,
  onCtaPress,
  onPress,
}: SessionCardProps) {
  const { colors, fontSize, fontWeight, spacing, withOpacity } = useTheme();

  const accent = (() => {
    switch (status) {
      case 'live':
        return colors.status.success.DEFAULT;
      case 'ready':
        return colors.input.focusBorder;
      case 'past':
        return colors.text.tertiary;
      default:
        return colors.text.accent;
    }
  })();

  return (
    <GlassCard variant="elevated" padding={spacing.lg} onPress={onPress} style={{ marginBottom: spacing.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md }}>
        <View
          style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            backgroundColor: withOpacity(accent, 0.16),
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {status === 'live' ? <LiveDot size={10} /> : <QrCode size={20} color={accent} />}
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <Text
              style={{ fontSize: fontSize.body, fontWeight: fontWeight.bold, color: colors.text.primary }}
              numberOfLines={1}
            >
              {courseCode}
            </Text>
            {status === 'live' && <Tag label="LIVE" tone="success" />}
            {status === 'ready' && <Tag label="•" tone="info" />}
          </View>
          <Text
            style={{ fontSize: fontSize.small, color: colors.text.tertiary, marginTop: 2 }}
            numberOfLines={1}
          >
            {courseName}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.xs }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Clock size={12} color={colors.text.tertiary} />
              <Text style={{ fontSize: fontSize.micro, color: colors.text.tertiary }}>
                {startTime}
                {endTime ? ` – ${endTime}` : ''}
              </Text>
            </View>
            {classroom && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, flex: 1 }}>
                <MapPin size={12} color={colors.text.tertiary} />
                <Text style={{ fontSize: fontSize.micro, color: colors.text.tertiary, flex: 1 }} numberOfLines={1}>
                  {classroom}
                </Text>
              </View>
            )}
          </View>
        </View>
      </View>

      {ctaLabel && onCtaPress && (
        <GlassButton
          title={ctaLabel}
          onPress={onCtaPress}
          variant={status === 'live' ? 'success' : 'primary'}
          size="sm"
          fullWidth
          style={{ marginTop: spacing.md }}
        />
      )}
    </GlassCard>
  );
}
