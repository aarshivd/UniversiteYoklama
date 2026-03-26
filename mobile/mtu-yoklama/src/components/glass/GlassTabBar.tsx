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
  const { glass, colors, tabBarHeight, tabBarMargin } = useTheme();
  const isAndroid = Platform.OS === 'android';
  const middleIndex = Math.floor(state.routes.length / 2);

  const containerStyle = {
    position: 'absolute' as const,
    bottom: tabBarMargin + insets.bottom,
    left: tabBarMargin,
    right: tabBarMargin,
    height: tabBarHeight,
    borderRadius: 24,
    overflow: 'hidden' as const,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    ...(isAndroid ? glass.androidFallbackNav : glass.nav),
    borderTopWidth: 0,
    borderWidth: 1,
    borderColor: colors.glass.border,
  };

  return (
    <View style={containerStyle} accessibilityRole="tabBar">
      {!isAndroid && (
        <BlurView
          intensity={glass.blurIntensity}
          tint={glass.blurTint}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
        />
      )}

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
          style={{ alignItems: 'center', marginTop: -16 }}
          accessibilityRole="tab"
          accessibilityState={{ selected: isFocused }}
          accessibilityLabel={label}
        >
          <LinearGradient
            colors={[universityColors.turquoise, universityColors.turquoiseLight]}
            style={{
              width: 56, height: 56, borderRadius: 28,
              alignItems: 'center', justifyContent: 'center',
              shadowColor: universityColors.turquoise,
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.4,
              shadowRadius: 12,
              elevation: 8,
            }}
          >
            {tabBarIcon?.({ color: '#FFFFFF', size: 26 })}
          </LinearGradient>
          <Text style={{ fontSize: 10, marginTop: 2, color: textColor, fontWeight: isFocused ? '600' : '400' }}>
            {label}
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 8 }}
      accessibilityRole="tab"
      accessibilityState={{ selected: isFocused }}
      accessibilityLabel={label}
    >
      <AnimatedView style={scaleStyle}>
        {tabBarIcon?.({ color: iconColor, size: 24 })}
      </AnimatedView>
      <Text style={{ fontSize: 10, marginTop: 2, color: textColor, fontWeight: isFocused ? '600' : '400' }}>
        {label}
      </Text>
      <AnimatedView style={[{
        width: 4, height: 4, borderRadius: 2,
        backgroundColor: universityColors.turquoise,
        marginTop: 2,
      }, dotStyle]} />
    </Pressable>
  );
}
