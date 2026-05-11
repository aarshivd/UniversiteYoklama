import React from 'react';
import { Pressable, Text, View, ActivityIndicator, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useTheme } from '@theme/ThemeContext';

interface GlassButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost' | 'success' | 'accent' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  fullWidth?: boolean;
  textColor?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const SIZE_MAP = {
  sm: { paddingV: 8, paddingH: 16, fontSize: 14 },
  md: { paddingV: 14, paddingH: 24, fontSize: 16 },
  lg: { paddingV: 18, paddingH: 32, fontSize: 18 },
} as const;

export function GlassButton({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon,
  iconPosition = 'left',
  fullWidth = false,
  textColor: textColorOverride,
  style,
  testID,
}: GlassButtonProps) {
  const { colors, glass, getShadow, theme, withOpacity } = useTheme();
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);
  const sizeConfig = SIZE_MAP[size];

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  const handlePressIn = () => {
    scale.value = withTiming(0.96, { duration: 100 });
    opacity.value = withTiming(0.8, { duration: 100 });
  };

  const handlePressOut = () => {
    scale.value = withTiming(1, { duration: 100 });
    opacity.value = withTiming(1, { duration: 100 });
  };

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress();
  };

  const isGradient = variant === 'primary' || variant === 'danger' || variant === 'success' || variant === 'accent';
  const gradientColors =
    variant === 'danger' ? colors.button.danger :
    variant === 'success' ? colors.button.success :
    variant === 'accent' ? colors.button.accent :
    colors.button.primary;

  const defaultTextColor =
    isGradient ? '#FFFFFF' :
    variant === 'ghost' ? colors.text.tertiary :
    variant === 'secondary' ? colors.text.primary :
    // Outline: soluk gri-altın metin — primary'den belirgin daha az dikkat çek.
    variant === 'outline' ? colors.text.accent :
    '#FFFFFF';

  const finalTextColor = textColorOverride ?? defaultTextColor;

  const primaryGlow: ViewStyle = variant === 'primary' ? {
    shadowColor: colors.accent.goldGlow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: theme === 'dark' ? 0.45 : 0.35,
    shadowRadius: 12,
    elevation: 6,
  } : {};

  const baseStyle: ViewStyle = {
    ...glass.button,
    paddingVertical: sizeConfig.paddingV,
    paddingHorizontal: sizeConfig.paddingH,
    ...(fullWidth && { width: '100%' as unknown as number }),
    ...(disabled && { opacity: 0.5 }),
    ...getShadow('button', theme),
    ...primaryGlow,
  };

  const secondaryStyle: ViewStyle = variant === 'secondary' ? {
    backgroundColor: colors.glass.background,
    borderWidth: 1,
    borderColor: colors.glass.border,
  } : {};

  const ghostStyle: ViewStyle = variant === 'ghost' ? {
    backgroundColor: 'transparent',
    elevation: 0,
    shadowOpacity: 0,
  } : {};

  const outlineStyle: ViewStyle = variant === 'outline' ? {
    // Outline: tamamen transparan + sadece altın kenarlık.
    // Android'de glass.button bg + shadow kombinasyonu iç bar artifact yaratıyordu — sıfırlandı.
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: withOpacity(colors.accent.gold, 0.65),
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  } : {};

  const renderContent = () => (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
      {loading ? (
        <ActivityIndicator size="small" color={finalTextColor} />
      ) : (
        <>
          {icon && iconPosition === 'left' && icon}
          <Text style={{ color: finalTextColor, fontSize: sizeConfig.fontSize, fontWeight: '600' }}>
            {title}
          </Text>
          {icon && iconPosition === 'right' && icon}
        </>
      )}
    </View>
  );

  return (
    <AnimatedPressable
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={disabled || loading}
      style={[animStyle, style]}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled, busy: loading }}
      testID={testID}
    >
      {isGradient ? (
        <LinearGradient
          colors={[...gradientColors]}
          locations={variant === 'primary' ? [...colors.button.primaryLocations] : undefined}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[baseStyle]}
        >
          {renderContent()}
        </LinearGradient>
      ) : (
        <View style={[baseStyle, secondaryStyle, ghostStyle, outlineStyle]}>
          {renderContent()}
        </View>
      )}
    </AnimatedPressable>
  );
}
