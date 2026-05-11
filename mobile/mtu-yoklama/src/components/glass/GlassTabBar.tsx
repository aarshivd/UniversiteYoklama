import React from 'react';
import { View, Pressable, Text, Platform } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useTheme } from '@theme/ThemeContext';
import { universityColors } from '@theme/colors';

const AnimatedView = Animated.View;

export function GlassTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { glass, colors, tabBarHeight, tabBarMargin, theme } = useTheme();
  const isAndroid = Platform.OS === 'android';
  const isDark = theme === 'dark';
  const middleIndex = Math.floor(state.routes.length / 2);

  // Outer wrapper — overflow:visible olmalı ki aktif gösterge çubuğu tab bar'ın
  // ÜSTÜNE taşsın (modern Material Design 3 / iOS 17 pattern). Glass blur + gradient
  // ise iç içe ayrı bir container'da overflow:hidden ile clip edilir.
  const outerStyle = {
    position: 'absolute' as const,
    bottom: tabBarMargin + insets.bottom,
    left: tabBarMargin,
    right: tabBarMargin,
    height: tabBarHeight,
    overflow: 'visible' as const,
  };

  const innerGlassStyle = {
    position: 'absolute' as const,
    top: 0, left: 0, right: 0, bottom: 0,
    borderRadius: 28,
    overflow: 'hidden' as const,
    ...(isAndroid ? glass.androidFallbackNav : glass.nav),
    backgroundColor: isDark ? 'rgba(15,18,30,0.78)' : (glass as any).nav?.backgroundColor,
    borderTopWidth: 0,
    borderWidth: 1,
    borderColor: isDark ? 'rgba(255,255,255,0.08)' : colors.glass.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: isDark ? 12 : 6 },
    shadowOpacity: isDark ? 0.45 : 0.18,
    shadowRadius: isDark ? 24 : 14,
    elevation: 10,
  };

  return (
    <View style={outerStyle} accessibilityRole="tablist">
      {/* Glass background — clipped */}
      <View style={innerGlassStyle}>
        {!isAndroid && (
          <BlurView
            intensity={isDark ? 60 : glass.blurIntensity}
            tint={isDark ? 'dark' : glass.blurTint}
            style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
          />
        )}
        {/* Dark mode'da hafif degrade üst-vurgu */}
        {isDark && (
          <LinearGradient
            colors={['rgba(46,196,209,0.10)', 'rgba(15,18,30,0)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 24 }}
            pointerEvents="none"
          />
        )}
      </View>

      {/* Tabs row — overflow:visible parent içinde, indicator dışarı taşar */}
      <View style={{ flexDirection: 'row', alignItems: 'center', height: tabBarHeight }}>
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key]!;
        const label = typeof options.tabBarLabel === 'string'
          ? options.tabBarLabel
          : options.title ?? route.name;
        const isFocused = state.index === index;
        const isMiddle = index === middleIndex;

        const onPress = () => {
          const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        };

        const iconColor = isFocused ? universityColors.turquoise : colors.text.tertiary;

        return (
          <TabItem
            key={route.key}
            label={label}
            isFocused={isFocused}
            isMiddle={isMiddle}
            onPress={onPress}
            iconColor={iconColor}
            options={options}
            route={route}
            textColor={isFocused ? universityColors.turquoise : colors.text.tertiary}
          />
        );
      })}
      </View>
    </View>
  );
}

interface TabItemProps {
  label: string;
  isFocused: boolean;
  isMiddle: boolean;
  onPress: () => void;
  iconColor: string;
  options: Record<string, unknown>;
  route: { key: string; name: string };
  textColor: string;
}

function TabItem({ label, isFocused, isMiddle, onPress, iconColor, options, route, textColor }: TabItemProps) {
  const scaleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: withTiming(isFocused ? 1 : 0.9, { duration: 200 }) }],
  }));

  const dotStyle = useAnimatedStyle(() => ({
    opacity: withTiming(isFocused ? 1 : 0, { duration: 200 }),
    transform: [{ scale: withTiming(isFocused ? 1 : 0, { duration: 200 }) }],
  }));

  const tabBarIcon = (options as { tabBarIcon?: (props: { color: string; size: number }) => React.ReactNode }).tabBarIcon;

  if (isMiddle) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Pressable
          onPress={onPress}
          style={{ alignItems: 'center', marginTop: -10 }}
          accessibilityRole="tab"
          accessibilityState={{ selected: isFocused }}
          accessibilityLabel={label}
        >
          <LinearGradient
            colors={[universityColors.turquoise, universityColors.turquoiseLight]}
            style={{
              width: 48, height: 48, borderRadius: 24,
              alignItems: 'center', justifyContent: 'center',
              shadowColor: universityColors.turquoise,
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.4,
              shadowRadius: 12,
              elevation: 8,
            }}
          >
            {tabBarIcon?.({ color: '#FFFFFF', size: 22 })}
          </LinearGradient>
          <Text
            numberOfLines={1}
            style={{
              fontSize: 10,
              lineHeight: 12,
              marginTop: 4,
              color: textColor,
              fontWeight: isFocused ? '600' : '400',
            }}
          >
            {label}
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 10 }}
      accessibilityRole="tab"
      accessibilityState={{ selected: isFocused }}
      accessibilityLabel={label}
    >
      {/* Aktif gösterge — tab bar'ın ÜSTÜNE taşar (overflow:visible parent ile çalışır).
          Modern Material Design 3 / iOS 17 pattern: ince yatay pill çubuk. */}
      <AnimatedView
        style={[{
          position: 'absolute',
          top: -3,
          width: 28,
          height: 3,
          borderRadius: 2,
          backgroundColor: universityColors.turquoise,
          shadowColor: universityColors.turquoise,
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.5,
          shadowRadius: 4,
          elevation: 4,
        }, dotStyle]}
      />
      <AnimatedView style={scaleStyle}>
        {tabBarIcon?.({ color: iconColor, size: 24 })}
      </AnimatedView>
      <Text style={{ fontSize: 10, marginTop: 4, color: textColor, fontWeight: isFocused ? '600' : '400' }}>
        {label}
      </Text>
    </Pressable>
  );
}
