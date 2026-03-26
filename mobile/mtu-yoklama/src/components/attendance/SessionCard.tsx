import React from 'react';
import { View } from 'react-native';

interface SessionCardProps {
  children?: React.ReactNode;
}

export function SessionCard({ children }: SessionCardProps) {
  return <View>{children}</View>;
}
