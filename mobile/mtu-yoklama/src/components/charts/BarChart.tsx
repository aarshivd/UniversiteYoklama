import React from 'react';
import Svg, { Rect, Line, Text as SvgText } from 'react-native-svg';
import { View } from 'react-native';

interface BarChartProps {
  data: { label: string; value: number; color?: string }[];
  width: number;
  height: number;
  maxValue?: number;
  barColor?: string;
  accessibilityLabel?: string;
}

export function BarChart({ data, width, height, maxValue, barColor = '#12A7CD', accessibilityLabel }: BarChartProps) {
  if (data.length === 0) return <View style={{ width, height }} />;
  const max = maxValue ?? Math.max(...data.map(d => d.value), 1);
  const paddingBottom = 24;
  const paddingTop = 8;
  const chartHeight = height - paddingBottom - paddingTop;
  const barWidth = (width / data.length) * 0.6;
  const gap = (width / data.length) * 0.4;

  return (
    <Svg width={width} height={height} accessibilityLabel={accessibilityLabel ?? 'Bar chart'}>
      {data.map((d, i) => {
        const barH = max > 0 ? (d.value / max) * chartHeight : 0;
        const x = i * (barWidth + gap) + gap / 2;
        const y = paddingTop + chartHeight - barH;
        return (
          <React.Fragment key={d.label}>
            <Rect x={x} y={y} width={barWidth} height={barH} fill={d.color ?? barColor} rx={3} />
            <SvgText x={x + barWidth / 2} y={height - 6} textAnchor="middle" fontSize={9} fill="#9CA3AF">
              {d.label.length > 5 ? d.label.slice(0, 5) + '…' : d.label}
            </SvgText>
          </React.Fragment>
        );
      })}
    </Svg>
  );
}
