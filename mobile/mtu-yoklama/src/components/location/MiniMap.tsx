import React from 'react';
import { View } from 'react-native';

interface MiniMapProps {
  children?: React.ReactNode;
}

export function MiniMap({ children }: MiniMapProps) {
  return <View>{children}</View>;
}
