import React from 'react';
import { Image, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import { universityColors } from '@theme/colors';

const SIZE_MAP = { sm: 36, md: 56, lg: 96, xl: 140 } as const;

interface LogoProps {
  size?: keyof typeof SIZE_MAP;
  variant?: 'mark' | 'mark-with-name';
  tinted?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Logo({ size = 'md', variant = 'mark', tinted, style }: LogoProps) {
  const { theme, colors } = useTheme();
  const px = SIZE_MAP[size];
  // Default: tinting'e izin verme — logo tasarım renkleri korunsun.
  // Yalnızca explicit `tinted={true}` ile ezilebilir.
  const shouldTint = tinted === true;
  const isDark = theme === 'dark';
  const titleColor = isDark ? '#FFFFFF' : universityColors.navy;
  const subtitleColor = isDark ? colors.text.secondary : universityColors.gray;

  return (
    <View style={[{ alignItems: 'center', gap: 10 }, style]}>
      <View
        style={{
          // Her iki modda zarif altın halo — light'da daha hafif, dark'da daha parlak.
          padding: 8,
          borderRadius: px + 8,
          backgroundColor: isDark ? 'rgba(185,156,113,0.10)' : 'rgba(185,156,113,0.06)',
          borderWidth: 1.5,
          borderColor: isDark ? 'rgba(185,156,113,0.38)' : 'rgba(185,156,113,0.30)',
          shadowColor: isDark ? 'rgba(185,156,113,0.6)' : 'rgba(185,156,113,0.45)',
          shadowOffset: { width: 0, height: 0 },
          shadowOpacity: isDark ? 0.5 : 0.35,
          shadowRadius: isDark ? 14 : 10,
          elevation: isDark ? 5 : 3,
        }}
      >
        <Image
          // eslint-disable-next-line @typescript-eslint/no-require-imports
          source={require('@assets/images/mtu-logo.png')}
          style={{
            width: px,
            height: px,
            resizeMode: 'contain',
            tintColor: shouldTint ? 'rgba(255,255,255,0.92)' : undefined,
          }}
          accessibilityLabel="Malatya Turgut Özal Üniversitesi logosu"
        />
      </View>
      {variant === 'mark-with-name' && (
        <View style={{ alignItems: 'center', gap: 2 }}>
          <View
            style={{
              width: px * 0.8,
              height: 1,
              backgroundColor: universityColors.gold,
              opacity: 0.6,
              marginBottom: 4,
            }}
          />
          <Text
            style={{
              fontSize: size === 'xl' ? 17 : size === 'lg' ? 15 : 13,
              fontWeight: '700',
              color: titleColor,
              textAlign: 'center',
              letterSpacing: 0.2,
            }}
          >
            Malatya Turgut Özal Üniversitesi
          </Text>
          <Text
            style={{
              fontSize: size === 'xl' ? 13 : 11,
              color: subtitleColor,
              textAlign: 'center',
            }}
          >
            Yoklama Sistemi
          </Text>
        </View>
      )}
    </View>
  );
}
