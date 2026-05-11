import React from 'react';
import { View, Text, ScrollView } from 'react-native';
import { Users, UserCheck, UserX, RefreshCw, Maximize2 } from 'lucide-react-native';
import { GlassCard } from '@components/glass/GlassCard';
import { QrSurface } from '@components/glass/QrSurface';
import { GlassButton } from '@components/glass/GlassButton';
import { KpiTile } from '@components/cards/KpiTile';
import { KpiGrid } from '@components/layout/KpiGrid';
import { ProgressBar } from '@components/ui/ProgressBar';
import { LiveDot } from '@components/ui/LiveDot';
import { Tag } from '@components/ui/Tag';
import { IconButton } from '@components/ui/IconButton';
import { useTheme } from '@theme/ThemeContext';

interface LiveAttendancePanelProps {
  courseCode: string;
  courseName: string;
  classroom?: string;
  sessionCode: string;
  qrData: string;
  presentCount: number;
  absentCount: number;
  totalEnrolled: number;
  attendanceRate: number;
  onRefreshQr: () => void;
  onFullscreen: () => void;
  refreshing?: boolean;
  presentLabel: string;
  absentLabel: string;
  enrolledLabel: string;
  rateLabel: string;
  liveLabel: string;
  qrCaption?: string;
}

export function LiveAttendancePanel({
  courseCode,
  courseName,
  classroom,
  sessionCode,
  qrData,
  presentCount,
  absentCount,
  totalEnrolled,
  attendanceRate,
  onRefreshQr,
  onFullscreen,
  refreshing,
  presentLabel,
  absentLabel,
  enrolledLabel,
  rateLabel,
  liveLabel,
  qrCaption,
}: LiveAttendancePanelProps) {
  const { colors, fontSize, fontWeight, spacing } = useTheme();

  return (
    <ScrollView contentContainerStyle={{ gap: spacing.md, paddingBottom: spacing['2xl'] }}>
      {/* Course header card */}
      <GlassCard variant="elevated" padding={spacing.lg}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: spacing.md }}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <Text
                style={{ fontSize: fontSize.h3, fontWeight: fontWeight.bold, color: colors.text.primary }}
                numberOfLines={1}
              >
                {courseCode}
              </Text>
              <LiveDot label={liveLabel} />
            </View>
            <Text
              style={{ fontSize: fontSize.bodySmall, color: colors.text.secondary }}
              numberOfLines={2}
            >
              {courseName}
            </Text>
            {classroom && (
              <Tag label={classroom} tone="info" style={{ marginTop: spacing.xs }} />
            )}
          </View>
        </View>
      </GlassCard>

      {/* QR card */}
      <GlassCard variant="elevated" padding={spacing.lg}>
        <View style={{ alignItems: 'center', gap: spacing.md }}>
          <QrSurface data={qrData} sessionCode={sessionCode} caption={qrCaption} onPress={onFullscreen} />
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <IconButton
              icon={<RefreshCw size={18} color={colors.input.focusBorder} />}
              onPress={onRefreshQr}
              variant="glass"
              accessibilityLabel="refresh QR"
              disabled={refreshing}
            />
            <IconButton
              icon={<Maximize2 size={18} color={colors.input.focusBorder} />}
              onPress={onFullscreen}
              variant="glass"
              accessibilityLabel="fullscreen QR"
            />
          </View>
        </View>
      </GlassCard>

      {/* KPI grid */}
      <KpiGrid columns={3}>
        <KpiTile
          icon={<UserCheck size={18} color={colors.status.success.DEFAULT} />}
          label={presentLabel}
          value={presentCount}
          tone="success"
        />
        <KpiTile
          icon={<UserX size={18} color={colors.status.error.DEFAULT} />}
          label={absentLabel}
          value={absentCount}
          tone="danger"
        />
        <KpiTile
          icon={<Users size={18} color={colors.input.focusBorder} />}
          label={enrolledLabel}
          value={totalEnrolled}
          tone="info"
        />
      </KpiGrid>

      {/* Attendance rate */}
      <GlassCard variant="elevated" padding={spacing.lg}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.sm }}>
          <Text style={{ fontSize: fontSize.bodySmall, fontWeight: fontWeight.semibold, color: colors.text.primary }}>
            {rateLabel}
          </Text>
          <Text style={{ fontSize: fontSize.bodySmall, fontWeight: fontWeight.bold, color: colors.input.focusBorder }}>
            %{Math.round(attendanceRate)}
          </Text>
        </View>
        <ProgressBar progress={attendanceRate} />
      </GlassCard>
    </ScrollView>
  );
}
