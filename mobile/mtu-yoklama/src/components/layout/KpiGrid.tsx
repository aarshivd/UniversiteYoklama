import React from 'react';
import { View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';

interface KpiGridProps {
  columns?: 2 | 3;
  children: React.ReactNode;
}

export function KpiGrid({ columns = 3, children }: KpiGridProps) {
  const { spacing } = useTheme();
  const items = React.Children.toArray(children);

  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
      {items.map((child, i) => (
        <View
          key={i}
          style={{
            flexBasis: columns === 2 ? '48%' : '31.5%',
            flexGrow: 1,
            minWidth: columns === 2 ? 140 : 100,
          }}
        >
          {child}
        </View>
      ))}
    </View>
  );
}
