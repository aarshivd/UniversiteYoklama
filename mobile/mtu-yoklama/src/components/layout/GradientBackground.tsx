import React from 'react';
import { type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useTheme } from '@theme/ThemeContext';
import { getColors } from '@theme/colors';
import { AnimatedMeshBackground } from './AnimatedMeshBackground';
import { AnimatedAuroraBackground } from './AnimatedAuroraBackground';
import { SparkBackground } from './SparkBackground';

interface GradientBackgroundProps {
  children: React.ReactNode;
  /**
   * 'spark' = MTÜ kimliği + statik diamond mesh + corner glow (DEFAULT, performant)
   * 'static' = plain linear gradient (token-driven, low cost)
   * 'animated' = mesh orbs (legacy, animated)
   * 'aurora' = blobs + base gradient (legacy, animated)
   * 'light'/'dark'/'auto' = static + theme override
   */
  variant?: 'spark' | 'static' | 'animated' | 'aurora' | 'light' | 'dark' | 'auto';
  style?: StyleProp<ViewStyle>;
}

export function GradientBackground({ children, variant = 'spark', style }: GradientBackgroundProps) {
  const { theme } = useTheme();

  if (variant === 'spark') {
    return <SparkBackground>{children}</SparkBackground>;
  }

  if (variant === 'aurora') {
    return (
      <AnimatedAuroraBackground>
        <StatusBar style={theme === 'light' ? 'dark' : 'light'} />
        {children}
      </AnimatedAuroraBackground>
    );
  }

  if (variant === 'animated') {
    return (
      <AnimatedMeshBackground>
        <StatusBar style={theme === 'light' ? 'dark' : 'light'} />
        {children}
      </AnimatedMeshBackground>
    );
  }

  // 'static' / 'light' / 'dark' / 'auto' — plain linear gradient driven by colors token
  const resolvedTheme = (variant === 'auto' || variant === 'static') ? theme : (variant as 'light' | 'dark');
  const themeColors = getColors(resolvedTheme);

  return (
    <LinearGradient
      colors={[...themeColors.background.gradient]}
      locations={[...themeColors.background.gradientLocations]}
      start={{ x: 0, y: 0 }}
      end={{ x: 0, y: 1 }}
      style={[{ flex: 1 }, style]}
    >
      <StatusBar style={resolvedTheme === 'light' ? 'dark' : 'light'} />
      {children}
    </LinearGradient>
  );
}
