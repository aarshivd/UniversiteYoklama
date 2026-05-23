import React from 'react';
import Svg, { Polyline, Polygon, Text as SvgText, Line } from 'react-native-svg';
import { View } from 'react-native';

interface AreaChartProps {
  data: number[];
  labels: string[];
  width: number;
  height: number;
  color?: string;
  accessibilityLabel?: string;
}

export function AreaChart({ data, labels, width, height, color = '#12A7CD', accessibilityLabel }: AreaChartProps) {
  if (data.length < 2) return <View style={{ width, height }} />;

  const paddingLeft = 8;
  const paddingRight = 8;
  const paddingTop = 8;
  const paddingBottom = 24;

  const chartW = width - paddingLeft - paddingRight;
  const chartH = height - paddingTop - paddingBottom;

  const max = Math.max(...data, 1);
  const min = Math.min(...data, 0);
  const range = max - min || 1;

  const toX = (i: number) => paddingLeft + (i / (data.length - 1)) * chartW;
  const toY = (v: number) => paddingTop + chartH - ((v - min) / range) * chartH;

  const linePoints = data.map((v, i) => `${toX(i)},${toY(v)}`).join(' ');

  const fillPoints = [
    `${toX(0)},${paddingTop + chartH}`,
    ...data.map((v, i) => `${toX(i)},${toY(v)}`),
    `${toX(data.length - 1)},${paddingTop + chartH}`,
  ].join(' ');

  return (
    <Svg width={width} height={height} accessibilityLabel={accessibilityLabel ?? 'Area chart'}>
      <Polygon points={fillPoints} fill={color} fillOpacity={0.15} />
      <Polyline points={linePoints} fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      {labels.map((label, i) => (
        <SvgText
          key={i}
          x={toX(i)}
          y={height - 6}
          textAnchor="middle"
          fontSize={9}
          fill="#9CA3AF"
        >
          {label.length > 4 ? label.slice(0, 4) + '…' : label}
        </SvgText>
      ))}
    </Svg>
  );
}
