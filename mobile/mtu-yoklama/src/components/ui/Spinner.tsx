import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { universityColors } from '@theme/colors';

interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  color?: string;
}

const SIZE_MAP = { sm: 20, md: 32, lg: 48 } as const;

export function Spinner({ size = 'md', color = universityColors.turquoise }: SpinnerProps) {
  return (
    <View style={{ alignItems: 'center', justifyContent: 'center', padding: 8 }}>
      <ActivityIndicator size={SIZE_MAP[size] > 36 ? 'large' : 'small'} color={color} />
    </View>
  );
}
