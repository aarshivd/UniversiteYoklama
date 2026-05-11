import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import { Avatar } from '@components/ui/Avatar';
import { Tag } from '@components/ui/Tag';
import { GlassCard } from '@components/glass/GlassCard';

type Status = 'present' | 'absent' | 'excused' | 'pending';

interface StudentRowProps {
  fullName: string;
  studentNumber?: string;
  attendanceRate?: number;
  status?: Status;
  statusLabel?: string;
  rightSlot?: React.ReactNode;
  onPress?: () => void;
}

export function StudentRow({
  fullName,
  studentNumber,
  attendanceRate,
  status,
  statusLabel,
  rightSlot,
  onPress,
}: StudentRowProps) {
  const { colors, fontSize, fontWeight, spacing } = useTheme();

  const tone =
    status === 'present' ? 'success' :
    status === 'absent' ? 'danger' :
    status === 'excused' ? 'info' :
    'neutral';

  const Wrap = onPress ? Pressable : View;

  return (
    <Wrap
      onPress={onPress as () => void}
      hitSlop={4}
      style={{ marginBottom: spacing.sm }}
    >
      <GlassCard variant="elevated" padding={spacing.md}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <Avatar name={fullName} size="sm" />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text
              style={{ fontSize: fontSize.bodySmall, fontWeight: fontWeight.semibold, color: colors.text.primary }}
              numberOfLines={1}
            >
              {fullName}
            </Text>
            {studentNumber && (
              <Text
                style={{ fontSize: fontSize.micro, color: colors.text.tertiary, marginTop: 2 }}
                numberOfLines={1}
              >
                {studentNumber}
              </Text>
            )}
          </View>
          <View style={{ alignItems: 'flex-end', gap: 4 }}>
            {attendanceRate != null && (
              <Text
                style={{
                  fontSize: fontSize.bodySmall,
                  fontWeight: fontWeight.bold,
                  color: colors.text.primary,
                }}
              >
                %{Math.round(attendanceRate)}
              </Text>
            )}
            {statusLabel && <Tag label={statusLabel} tone={tone} />}
            {rightSlot}
          </View>
        </View>
      </GlassCard>
    </Wrap>
  );
}
