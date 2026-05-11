import React from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '@theme/ThemeContext';

interface HeroBlobProps {
  variant?: 'turquoise' | 'gold' | 'orange' | 'navy';
  size?: number;
  position?: 'top-right' | 'bottom-left' | 'top-left' | 'bottom-right';
  opacity?: number;
  style?: StyleProp<ViewStyle>;
}

export function HeroBlob({
  variant = 'turquoise',
  size = 220,
  position = 'top-right',
  opacity = 0.5,
  style,
}: HeroBlobProps) {
  const { colors, withOpacity } = useTheme();

  const palette = (() => {
    switch (variant) {
      case 'gold':
        return [withOpacity('#B99C71', 0.55), withOpacity('#EF7F1A', 0.05)] as const;
      case 'orange':
        return [withOpacity('#EF7F1A', 0.45), withOpacity('#B99C71', 0.04)] as const;
      case 'navy':
        return [withOpacity('#262F59', 0.5), withOpacity('#12A7CD', 0.03)] as const;
      default:
        return [withOpacity('#12A7CD', 0.5), withOpacity('#262F59', 0.03)] as const;
    }
  })();

  const positionStyle: ViewStyle = (() => {
    const half = -size * 0.35;
    switch (position) {
      case 'top-left':
        return { top: half, left: half };
      case 'bottom-left':
        return { bottom: half, left: half };
      case 'bottom-right':
        return { bottom: half, right: half };
      default:
        return { top: half, right: half };
    }
  })();

  return (
    <View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          width: size,
          height: size,
          borderRadius: size / 2,
          opacity,
          overflow: 'hidden',
        },
        positionStyle,
        style,
      ]}
    >
      <LinearGradient
        colors={[...palette]}
        start={{ x: 0.2, y: 0.2 }}
        end={{ x: 0.8, y: 0.8 }}
        style={{ flex: 1 }}
      />
    </View>
  );
}
