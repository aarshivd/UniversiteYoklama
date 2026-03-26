import React from 'react';
import { View } from 'react-native';

interface QRDisplayProps {
  children?: React.ReactNode;
}

export function QRDisplay({ children }: QRDisplayProps) {
  return <View>{children}</View>;
}
