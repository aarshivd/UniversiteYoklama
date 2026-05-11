import React from 'react';
import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '@theme/ThemeContext';

interface GlassStatCardProps {
  label: string;
  value: string | number;
  icon?: React.ReactNode;
  iconColor?: string;
  trend?: 'up' | 'down' | 'neutral';
  style?: StyleProp<ViewStyle>;
}

export function GlassStatCard({ label, value, icon, iconColor, trend, style }: GlassStatCardProps) {
  const { colors } = useTheme();

  const trendColor =
    trend === 'up' ? colors.status.success.DEFAULT :
    trend === 'down' ? colors.status.error.DEFAULT :
    colors.text.tertiary;

  const trendSymbol = trend === 'up' ? '↑' : trend === 'down' ? '↓' : '';

  const container: ViewStyle = {
    backgroundColor: colors.glass.background,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.glass.border,
    padding: 16,
    flex: 1,
  };

  return (
    <View style={[container, style as ViewStyle]}>
      {icon && (
        <View
          style={{
            width: 36,
            height: 36,
            borderRadius: 10,
            backgroundColor: iconColor ? `${iconColor}22` : colors.glass.backgroundMedium,
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 10,
          }}
        >
          {icon}
        </View>
      )}
      <Text style={{ fontSize: 26, fontWeight: '700', color: colors.text.primary, letterSpacing: -0.5 }}>
        {value}
        {trendSymbol ? (
          <Text style={{ fontSize: 14, color: trendColor }}> {trendSymbol}</Text>
        ) : null}
      </Text>
      <Text style={{ fontSize: 12, color: colors.text.tertiary, marginTop: 4, fontWeight: '500' }}>{label}</Text>
    </View>
  );
}
