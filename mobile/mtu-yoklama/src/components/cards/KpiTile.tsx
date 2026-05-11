import React from 'react';
import { View, Text, type StyleProp, type ViewStyle } from 'react-native';
import { TrendingUp, TrendingDown } from 'lucide-react-native';
import { GlassCard } from '@components/glass/GlassCard';
import { useTheme } from '@theme/ThemeContext';

type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger' | 'accent';

interface KpiTileProps {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  tone?: Tone;
  trend?: { value: number; positive?: boolean };
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  testID?: string;
}

export function KpiTile({
  icon,
  label,
  value,
  tone = 'neutral',
  trend,
  style,
  onPress,
  testID,
}: KpiTileProps) {
  const { colors, fontSize, fontWeight, spacing, withOpacity } = useTheme();

  const accent = (() => {
    switch (tone) {
      case 'info':
        return colors.status.info.DEFAULT;
      case 'success':
        return colors.status.success.DEFAULT;
      case 'warning':
        return colors.status.warning.DEFAULT;
      case 'danger':
        return colors.status.error.DEFAULT;
      case 'accent':
        return colors.text.accent;
      default:
        return colors.input.focusBorder;
    }
  })();

  const trendColor = trend?.positive ? colors.status.success.DEFAULT : colors.status.error.DEFAULT;

  return (
    <GlassCard variant="elevated" padding={spacing.lg} onPress={onPress} testID={testID} style={style}>
      <View
        style={{
          width: 36,
          height: 36,
          borderRadius: 12,
          backgroundColor: withOpacity(accent, 0.16),
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: spacing.sm,
        }}
      >
        {icon}
      </View>
      <Text
        style={{
          fontSize: fontSize.h2,
          fontWeight: fontWeight.bold,
          color: colors.text.primary,
          letterSpacing: -0.5,
        }}
        numberOfLines={1}
      >
        {value}
      </Text>
      <Text
        style={{
          fontSize: fontSize.small,
          fontWeight: fontWeight.medium,
          color: colors.text.tertiary,
          marginTop: 2,
        }}
        numberOfLines={1}
      >
        {label}
      </Text>
      {trend && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: spacing.xs }}>
          {trend.positive ? (
            <TrendingUp size={12} color={trendColor} />
          ) : (
            <TrendingDown size={12} color={trendColor} />
          )}
          <Text style={{ fontSize: fontSize.micro, fontWeight: fontWeight.semibold, color: trendColor }}>
            {trend.value > 0 ? '+' : ''}
            {trend.value}%
          </Text>
        </View>
      )}
    </GlassCard>
  );
}
