import React from 'react';
import { View } from 'react-native';

interface LocationStatusCardProps {
  children?: React.ReactNode;
}

export function LocationStatusCard({ children }: LocationStatusCardProps) {
  return <View>{children}</View>;
}
