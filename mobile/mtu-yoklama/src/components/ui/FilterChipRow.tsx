import React from 'react';
import { ScrollView, View } from 'react-native';
import { Chip } from './Chip';
import { useTheme } from '@theme/ThemeContext';

export interface FilterOption<T extends string> {
  value: T;
  label: string;
  icon?: React.ReactNode;
}

interface FilterChipRowProps<T extends string> {
  options: FilterOption<T>[];
  selected: T;
  onChange: (v: T) => void;
  size?: 'sm' | 'md';
}

export function FilterChipRow<T extends string>({
  options,
  selected,
  onChange,
  size = 'md',
}: FilterChipRowProps<T>) {
  const { spacing } = useTheme();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: spacing.sm, paddingVertical: 2 }}
    >
      {options.map((opt) => (
        <Chip
          key={opt.value}
          label={opt.label}
          icon={opt.icon}
          size={size}
          selected={selected === opt.value}
          onPress={() => onChange(opt.value)}
        />
      ))}
      <View style={{ width: 4 }} />
    </ScrollView>
  );
}
