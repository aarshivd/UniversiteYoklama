import React from 'react';
import { View } from 'react-native';

interface QRScannerOverlayProps {
  children?: React.ReactNode;
}

export function QRScannerOverlay({ children }: QRScannerOverlayProps) {
  return <View>{children}</View>;
}
