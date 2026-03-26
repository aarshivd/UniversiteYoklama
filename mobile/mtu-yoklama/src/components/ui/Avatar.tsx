import React from 'react';
import { View, Text, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { universityColors } from '@theme/colors';

interface AvatarProps {
  name: string;
  size?: 'sm' | 'md' | 'lg';
  imageUri?: string;
}

const SIZE_MAP = { sm: 36, md: 48, lg: 72 } as const;
const FONT_MAP = { sm: 14, md: 18, lg: 28 } as const;

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return `${parts[0]![0]}${parts[parts.length - 1]![0]}`.toUpperCase();
  return (parts[0]?.[0] ?? '?').toUpperCase();
}

export function Avatar({ name, size = 'md', imageUri }: AvatarProps) {
  const dim = SIZE_MAP[size];
  const fs = FONT_MAP[size];

  if (imageUri) {
    return (
      <Image
        source={{ uri: imageUri }}
        style={{ width: dim, height: dim, borderRadius: dim / 2 }}
        accessibilityLabel={name}
      />
    );
  }

  return (
    <LinearGradient
      colors={[universityColors.navy, universityColors.turquoise]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{
        width: dim, height: dim, borderRadius: dim / 2,
        alignItems: 'center', justifyContent: 'center',
      }}
    >
      <Text style={{ color: '#FFFFFF', fontSize: fs, fontWeight: '700' }} accessibilityLabel={name}>
        {getInitials(name)}
      </Text>
    </LinearGradient>
  );
}
