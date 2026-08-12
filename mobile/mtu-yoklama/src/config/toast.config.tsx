import React from 'react';
import { View, Text, Platform, StyleSheet, Pressable } from 'react-native';
import type { BaseToastProps } from 'react-native-toast-message';
import Toast from 'react-native-toast-message';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  withSpring,
  withDelay,
  runOnJS,
  Easing,
} from 'react-native-reanimated';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Info,
  X,
} from 'lucide-react-native';
import { useTheme } from '@theme/ThemeContext';
import { mtuTurquoise, mtuGold, mtuNavy, mtuOrange } from '@theme/colors';

type ToastVariant = 'success' | 'error' | 'warning' | 'info';

interface VariantSpec {
  accent: string;
  accentGlow: string;
  gradientColors: readonly [string, string];
  Icon: typeof CheckCircle2;
  iconBg: (isDark: boolean) => string;
}

const VARIANTS: Record<ToastVariant, VariantSpec> = {
  success: {
    accent: '#10B981',
    accentGlow: 'rgba(16, 185, 129, 0.25)',
    gradientColors: ['#10B981', '#059669'] as const,
    Icon: CheckCircle2,
    iconBg: (isDark: boolean) =>
      isDark ? 'rgba(16, 185, 129, 0.18)' : 'rgba(16, 185, 129, 0.12)',
  },
  error: {
    accent: '#EF4444',
    accentGlow: 'rgba(239, 68, 68, 0.25)',
    gradientColors: ['#EF4444', '#DC2626'] as const,
    Icon: XCircle,
    iconBg: (isDark: boolean) =>
      isDark ? 'rgba(239, 68, 68, 0.18)' : 'rgba(239, 68, 68, 0.12)',
  },
  warning: {
    accent: mtuOrange[500],
    accentGlow: 'rgba(239, 127, 26, 0.25)',
    gradientColors: [mtuOrange[500], mtuGold[600]] as const,
    Icon: AlertTriangle,
    iconBg: (isDark: boolean) =>
      isDark ? 'rgba(239, 127, 26, 0.18)' : 'rgba(239, 127, 26, 0.12)',
  },
  info: {
    accent: mtuTurquoise[500],
    accentGlow: 'rgba(18, 167, 205, 0.25)',
    gradientColors: [mtuTurquoise[500], mtuTurquoise[600]] as const,
    Icon: Info,
    iconBg: (isDark: boolean) =>
      isDark ? 'rgba(18, 167, 205, 0.18)' : 'rgba(18, 167, 205, 0.12)',
  },
};

interface CustomToastProps extends BaseToastProps {
  variant: ToastVariant;
}

function GlassToastInner({ variant, text1, text2, onPress }: CustomToastProps) {
  const { colors, isDark } = useTheme();
  const { accent, accentGlow, gradientColors, Icon, iconBg } = VARIANTS[variant];
  const isAndroid = Platform.OS === 'android';

  // Glass background matching GlassCard design language
  const glassBackground = isDark
    ? 'rgba(14, 17, 35, 0.88)'
    : 'rgba(255, 255, 255, 0.82)';
  const glassBorder = isDark
    ? 'rgba(18, 167, 205, 0.20)'
    : 'rgba(38, 47, 89, 0.12)';
  const titleColor = isDark ? '#FFFFFF' : mtuNavy[900];
  const bodyColor = isDark ? mtuNavy[200] : mtuNavy[700];
  const dismissColor = isDark ? mtuNavy[300] : mtuNavy[400];

  // Animation
  const scale = useSharedValue(0.92);
  const translateY = useSharedValue(-12);
  const opacity = useSharedValue(0);
  const iconScale = useSharedValue(0);

  React.useEffect(() => {
    opacity.value = withTiming(1, { duration: 280, easing: Easing.out(Easing.cubic) });
    translateY.value = withSpring(0, { damping: 18, stiffness: 180, mass: 0.8 });
    scale.value = withSpring(1, { damping: 16, stiffness: 200, mass: 0.7 });
    iconScale.value = withDelay(
      120,
      withSpring(1, { damping: 12, stiffness: 220, mass: 0.6 }),
    );
  }, []);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  const iconAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: iconScale.value }],
  }));

  const handleDismiss = () => {
    opacity.value = withTiming(0, { duration: 200 });
    translateY.value = withTiming(-20, { duration: 200 }, () => {
      runOnJS(Toast.hide)();
    });
  };

  return (
    <Animated.View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={[
        {
          width: '92%',
          maxWidth: 400,
          marginTop: Platform.OS === 'ios' ? 4 : 8,
          borderRadius: 18,
          overflow: 'hidden',
          // Glass shadow
          shadowColor: isDark ? accent : '#000',
          shadowOffset: { width: 0, height: 6 },
          shadowOpacity: isDark ? 0.35 : 0.12,
          shadowRadius: 16,
          elevation: 8,
        },
        containerStyle,
      ]}
    >
      {/* Glass container */}
      <View
        style={{
          borderRadius: 18,
          borderWidth: 1,
          borderColor: glassBorder,
          overflow: 'hidden',
          backgroundColor: isAndroid ? glassBackground : 'transparent',
        }}
      >
        {/* iOS BlurView layer */}
        {!isAndroid && (
          <BlurView
            intensity={isDark ? 40 : 60}
            tint={isDark ? 'dark' : 'light'}
            style={StyleSheet.absoluteFill}
          />
        )}

        {/* Subtle glass overlay for depth */}
        {!isAndroid && (
          <View
            style={[
              StyleSheet.absoluteFill,
              { backgroundColor: glassBackground },
            ]}
          />
        )}

        {/* Top accent gradient strip — MTU brand identity */}
        <LinearGradient
          colors={[...gradientColors]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: 3,
            zIndex: 2,
          }}
        />

        {/* Accent glow — subtle radial at the left */}
        <View
          style={{
            position: 'absolute',
            top: -10,
            left: -10,
            width: 80,
            height: 80,
            borderRadius: 40,
            backgroundColor: accentGlow,
            opacity: 0.6,
          }}
        />

        {/* Content row */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'flex-start',
            paddingTop: 15,
            paddingBottom: 14,
            paddingLeft: 14,
            paddingRight: 10,
            gap: 12,
            position: 'relative',
            zIndex: 1,
          }}
        >
          {/* Icon container with glass-like background */}
          <Animated.View
            style={[
              {
                width: 36,
                height: 36,
                borderRadius: 11,
                backgroundColor: iconBg(isDark),
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 1,
                borderColor: isDark
                  ? `${accent}33`
                  : `${accent}22`,
              },
              iconAnimStyle,
            ]}
          >
            <Icon size={19} color={accent} />
          </Animated.View>

          {/* Text content */}
          <View style={{ flex: 1, paddingTop: 1 }}>
            {text1 ? (
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: '700',
                  color: titleColor,
                  letterSpacing: -0.2,
                  lineHeight: 19,
                }}
                numberOfLines={2}
              >
                {text1}
              </Text>
            ) : null}
            {text2 ? (
              <Text
                style={{
                  fontSize: 12.5,
                  fontWeight: '500',
                  color: bodyColor,
                  marginTop: text1 ? 3 : 0,
                  lineHeight: 17,
                  letterSpacing: -0.1,
                }}
                numberOfLines={3}
              >
                {text2}
              </Text>
            ) : null}
          </View>

          {/* Dismiss button */}
          <Pressable
            onPress={handleDismiss}
            hitSlop={10}
            style={{
              width: 26,
              height: 26,
              borderRadius: 8,
              alignItems: 'center',
              justifyContent: 'center',
              marginTop: -1,
            }}
          >
            <X size={14} color={dismissColor} />
          </Pressable>
        </View>
      </View>
    </Animated.View>
  );
}

export const toastConfig = {
  success: (props: BaseToastProps) => (
    <GlassToastInner {...props} variant="success" />
  ),
  error: (props: BaseToastProps) => (
    <GlassToastInner {...props} variant="error" />
  ),
  warning: (props: BaseToastProps) => (
    <GlassToastInner {...props} variant="warning" />
  ),
  info: (props: BaseToastProps) => (
    <GlassToastInner {...props} variant="info" />
  ),
};
