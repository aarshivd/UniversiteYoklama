import React from 'react';
import Svg, { Path, Text as SvgText } from 'react-native-svg';
import { View } from 'react-native';

interface PieSlice {
  value: number;
  color: string;
  label?: string;
}

interface PieChartProps {
  data: PieSlice[];
  size: number;
  accessibilityLabel?: string;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function slicePath(cx: number, cy: number, r: number, startAngle: number, endAngle: number): string {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;
  return [
    `M ${cx} ${cy}`,
    `L ${start.x} ${start.y}`,
    `A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y}`,
    'Z',
  ].join(' ');
}

const DEFAULT_COLORS = ['#12A7CD', '#8B5CF6', '#F59E0B', '#10B981', '#EF4444', '#6366F1'];

export function PieChart({ data, size, accessibilityLabel }: PieChartProps) {
  const validData = data.slice(0, 6).filter(d => d.value > 0);
  if (validData.length === 0) return <View style={{ width: size, height: size }} />;

  const total = validData.reduce((s, d) => s + d.value, 0);
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - 4;

  let current = 0;
  const slices = validData.map((d, i) => {
    const angle = (d.value / total) * 360;
    const start = current;
    current += angle;
    return { ...d, startAngle: start, endAngle: current, color: d.color ?? DEFAULT_COLORS[i % DEFAULT_COLORS.length] };
  });

  return (
    <Svg width={size} height={size} accessibilityLabel={accessibilityLabel ?? 'Pie chart'}>
      {slices.map((s, i) => (
        <Path
          key={i}
          d={slicePath(cx, cy, r, s.startAngle, s.endAngle)}
          fill={s.color}
          stroke="#00000022"
          strokeWidth={1}
        />
      ))}
    </Svg>
  );
}
