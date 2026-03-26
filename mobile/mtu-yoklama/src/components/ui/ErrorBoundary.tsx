import React from 'react';
import { View } from 'react-native';

interface ErrorBoundaryProps {
  children?: React.ReactNode;
}

export function ErrorBoundary({ children }: ErrorBoundaryProps) {
  return <View>{children}</View>;
}
