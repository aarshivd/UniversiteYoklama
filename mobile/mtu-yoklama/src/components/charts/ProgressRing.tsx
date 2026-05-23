import React from 'react';
import Svg, { Circle, Text as SvgText } from 'react-native-svg';

interface ProgressRingProps {
  progress: number;
  size: number;
  strokeWidth: number;
  color: string;
  trackColor?: string;
  label?: string;
}

export function ProgressRing({ progress, size, strokeWidth, color, trackColor = '#E5E7EB', label }: ProgressRingProps) {
  const clamped = Math.min(100, Math.max(0, progress));
  const r = (size - strokeWidth) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const circumference = 2 * Math.PI * r;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <Svg width={size} height={size} accessibilityLabel={`Progress: ${clamped}%`}>
      <Circle
        cx={cx}
        cy={cy}
        r={r}
        stroke={trackColor}
        strokeWidth={strokeWidth}
        fill="none"
      />
      <Circle
        cx={cx}
        cy={cy}
        r={r}
        stroke={color}
        strokeWidth={strokeWidth}
        fill="none"
        strokeDasharray={`${circumference} ${circumference}`}
        strokeDashoffset={offset}
        strokeLinecap="round"
        rotation={-90}
        origin={`${cx}, ${cy}`}
      />
      {label !== undefined && (
        <SvgText
          x={cx}
          y={cy + 5}
          textAnchor="middle"
          fontSize={size * 0.18}
          fontWeight="bold"
          fill={color}
        >
          {label}
        </SvgText>
      )}
    </Svg>
  );
}
