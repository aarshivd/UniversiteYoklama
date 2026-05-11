import React, { useState, useEffect, useCallback } from 'react';
import { Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { useTheme } from '@theme/ThemeContext';

interface CountdownTimerProps {
  endTime: string;
  onExpire?: () => void;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

const SIZE_MAP = { sm: 16, md: 22, lg: 32 } as const;

function getRemainingSeconds(endTime: string): number {
  return Math.max(0, Math.floor((new Date(endTime).getTime() - Date.now()) / 1000));
}

function formatTime(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function CountdownTimer({ endTime, onExpire, size = 'md', showLabel = false }: CountdownTimerProps) {
  const { colors } = useTheme();
  const [remaining, setRemaining] = useState(() => getRemainingSeconds(endTime));
  const scale = useSharedValue(1);
  const fs = SIZE_MAP[size];

  useEffect(() => {
    const interval = setInterval(() => {
      const secs = getRemainingSeconds(endTime);
      setRemaining(secs);
      if (secs <= 0) {
        clearInterval(interval);
        onExpire?.();
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [endTime, onExpire]);

  useEffect(() => {
    if (remaining <= 60 && remaining > 0) {
      scale.value = withRepeat(
        withSequence(
          withTiming(1.05, { duration: remaining <= 60 ? 250 : 400 }),
          withTiming(1, { duration: remaining <= 60 ? 250 : 400 }),
        ),
        -1,
        true,
      );
    } else {
      scale.value = 1;
    }
  }, [remaining <= 60, remaining <= 300]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const textColor =
    remaining <= 60 ? colors.status.error.DEFAULT :
    remaining <= 300 ? colors.status.warning.DEFAULT :
    colors.text.primary;

  if (remaining <= 0) {
    return (
      <Text style={{ fontSize: fs, fontWeight: '700', color: colors.status.error.DEFAULT }}>
        Süre Doldu
      </Text>
    );
  }

  return (
    <View style={{ alignItems: 'center' }}>
      {showLabel && (
        <Text style={{ fontSize: 12, color: colors.text.tertiary, marginBottom: 4 }}>Kalan Süre</Text>
      )}
      <Animated.Text style={[{ fontSize: fs, fontWeight: '700', color: textColor, fontVariant: ['tabular-nums'] }, animStyle]}>
        {formatTime(remaining)}
      </Animated.Text>
    </View>
  );
}
