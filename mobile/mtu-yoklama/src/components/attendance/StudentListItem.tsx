import React from 'react';
import { View } from 'react-native';

interface StudentListItemProps {
  children?: React.ReactNode;
}

export function StudentListItem({ children }: StudentListItemProps) {
  return <View>{children}</View>;
}
