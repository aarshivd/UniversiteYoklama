import React from 'react';
import { type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useTheme } from '@theme/ThemeContext';

interface GradientBackgroundProps {
  children: React.ReactNode;
  variant?: 'light' | 'dark' | 'auto';
  style?: StyleProp<ViewStyle>;
}

export function GradientBackground({ children, variant = 'auto', style }: GradientBackgroundProps) {
  const { colors, theme } = useTheme();
  const resolvedTheme = variant === 'auto' ? theme : variant;
  const gradientColors = resolvedTheme === 'light'
    ? ['#F8FAFC', '#EEF2FF', '#E0E7FF']
    : ['#0F172A', '#1E293B', '#262F59'];
  const locations = resolvedTheme === 'light' ? [0, 0.5, 1] : [0, 0.4, 1];

  return (
    <LinearGradient
      colors={gradientColors}
      locations={locations}
      start={{ x: 0, y: 0 }}
      end={{ x: 0, y: 1 }}
      style={[{ flex: 1 }, style]}
    >
      <StatusBar style={resolvedTheme === 'light' ? 'dark' : 'light'} />
      {children}
    </LinearGradient>
  );
}
