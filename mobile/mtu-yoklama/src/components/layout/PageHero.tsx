import React from 'react';
import { View, Text, type StyleProp, type ViewStyle } from 'react-native';
import { GlassCard } from '@components/glass/GlassCard';
import { HeroBlob } from '@components/glass/HeroBlob';
import { useTheme } from '@theme/ThemeContext';

interface PageHeroProps {
  greeting?: string;
  title: string;
  subtitle?: string;
  leftSlot?: React.ReactNode;
  rightSlot?: React.ReactNode;
  blobVariant?: 'turquoise' | 'gold' | 'orange' | 'navy';
  variant?: 'glass' | 'plain';
  style?: StyleProp<ViewStyle>;
}

export function PageHero({
  greeting,
  title,
  subtitle,
  leftSlot,
  rightSlot,
  blobVariant = 'turquoise',
  variant = 'glass',
  style,
}: PageHeroProps) {
  const { colors, fontSize, fontWeight, spacing } = useTheme();

  const content = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, position: 'relative', zIndex: 1 }}>
      {leftSlot}
      <View style={{ flex: 1, minWidth: 0 }}>
        {greeting && (
          <Text style={{ fontSize: fontSize.small, color: colors.text.tertiary }} numberOfLines={1}>
            {greeting}
          </Text>
        )}
        <Text
          style={{
            fontSize: fontSize.h2,
            fontWeight: fontWeight.bold,
            color: colors.text.primary,
            letterSpacing: -0.5,
            marginTop: greeting ? 2 : 0,
          }}
          numberOfLines={1}
        >
          {title}
        </Text>
        {subtitle && (
          <Text
            style={{
              fontSize: fontSize.small,
              color: colors.text.tertiary,
              marginTop: 2,
            }}
            numberOfLines={2}
          >
            {subtitle}
          </Text>
        )}
      </View>
      {rightSlot}
    </View>
  );

  if (variant === 'plain') {
    return <View style={[{ paddingVertical: spacing.md }, style]}>{content}</View>;
  }

  return (
    <View style={[{ position: 'relative' }, style]}>
      <GlassCard variant="elevated" padding={spacing.lg} style={{ overflow: 'hidden' }}>
        <HeroBlob variant={blobVariant} size={200} position="top-right" opacity={0.6} />
        <HeroBlob variant="gold" size={140} position="bottom-left" opacity={0.35} />
        {content}
      </GlassCard>
    </View>
  );
}
