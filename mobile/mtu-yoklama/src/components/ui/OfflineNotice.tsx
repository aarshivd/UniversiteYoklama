import React from 'react';
import { View } from 'react-native';

interface OfflineNoticeProps {
  children?: React.ReactNode;
}

export function OfflineNotice({ children }: OfflineNoticeProps) {
  return <View>{children}</View>;
}
