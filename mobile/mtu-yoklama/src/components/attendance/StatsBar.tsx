import React from 'react';
import { View } from 'react-native';

interface StatsBarProps {
  children?: React.ReactNode;
}

export function StatsBar({ children }: StatsBarProps) {
  return <View>{children}</View>;
}
