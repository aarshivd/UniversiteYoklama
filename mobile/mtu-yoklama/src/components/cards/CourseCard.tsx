import React from 'react';
import { View, Text } from 'react-native';
import { BookOpen, ChevronRight } from 'lucide-react-native';
import { GlassCard } from '@components/glass/GlassCard';
import { ProgressBar } from '@components/ui/ProgressBar';
import { Tag } from '@components/ui/Tag';
import { useTheme } from '@theme/ThemeContext';

interface CourseCardProps {
  code: string;
  name: string;
  enrolled?: number;
  attendanceRate?: number;
  atRiskCount?: number;
  rightSlot?: React.ReactNode;
  onPress?: () => void;
  testID?: string;
}

export function CourseCard({
  code,
  name,
  enrolled,
  attendanceRate,
  atRiskCount,
  rightSlot,
  onPress,
  testID,
}: CourseCardProps) {
  const { colors, fontSize, fontWeight, spacing, withOpacity } = useTheme();


  return (
    <GlassCard variant="elevated" padding={spacing.lg} onPress={onPress} testID={testID}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md }}>
        <View
          style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            backgroundColor: withOpacity(colors.input.focusBorder, 0.16),
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <BookOpen size={20} color={colors.input.focusBorder} />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text
            style={{ fontSize: fontSize.body, fontWeight: fontWeight.bold, color: colors.text.primary }}
            numberOfLines={1}
          >
            {code}
          </Text>
          <Text
            style={{ fontSize: fontSize.small, color: colors.text.tertiary, marginTop: 2 }}
            numberOfLines={2}
          >
            {name}
          </Text>
        </View>
        {rightSlot ?? (onPress && <ChevronRight size={18} color={colors.text.tertiary} />)}
      </View>

      {(attendanceRate != null || enrolled != null || atRiskCount != null) && (
        <View style={{ marginTop: spacing.md, gap: spacing.sm }}>
          {attendanceRate != null && (
            <View>
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  marginBottom: 4,
                }}
              >
                <Text style={{ fontSize: fontSize.micro, color: colors.text.tertiary }}>
                  {Math.round(attendanceRate)}%
                </Text>
              </View>
              <ProgressBar progress={attendanceRate} />
            </View>
          )}
          <View style={{ flexDirection: 'row', gap: spacing.xs }}>
            {enrolled != null && <Tag label={`${enrolled}`} tone="info" />}
            {atRiskCount != null && atRiskCount > 0 && (
              <Tag label={`${atRiskCount}`} tone="warning" />
            )}
          </View>
        </View>
      )}
    </GlassCard>
  );
}
