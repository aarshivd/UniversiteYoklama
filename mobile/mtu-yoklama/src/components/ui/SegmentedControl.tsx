import React from 'react';
import { View, Pressable, Text, LayoutChangeEvent } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '@theme/ThemeContext';
import { universityColors } from '@theme/colors';

interface SegmentedControlProps {
  segments: string[];
  selectedIndex: number;
  onChange: (index: number) => void;
}

export function SegmentedControl({ segments, selectedIndex, onChange }: SegmentedControlProps) {
  const { colors, glass } = useTheme();
  const containerWidth = useSharedValue(0);
  const segmentWidth = segments.length > 0 ? 100 / segments.length : 100;

  const onLayout = (e: LayoutChangeEvent) => {
    containerWidth.value = e.nativeEvent.layout.width;
  };

  const indicatorStyle = useAnimatedStyle(() => {
    const w = containerWidth.value / (segments.length || 1);
    return {
      width: w - 4,
      transform: [{ translateX: withTiming(selectedIndex * w + 2, { duration: 200 }) }],
    };
  });

  return (
    <View
      onLayout={onLayout}
      style={{
        flexDirection: 'row',
        backgroundColor: colors.glass.background,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: colors.glass.border,
        height: 44,
        padding: 2,
        position: 'relative',
      }}
    >
      <Animated.View style={[{
        position: 'absolute', top: 2, bottom: 2,
        borderRadius: 10, overflow: 'hidden',
      }, indicatorStyle]}>
        <LinearGradient
          colors={[universityColors.turquoise, universityColors.turquoiseLight]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={{ flex: 1, borderRadius: 10 }}
        />
      </Animated.View>

      {segments.map((segment, index) => {
        const isSelected = index === selectedIndex;
        return (
          <Pressable
            key={segment}
            onPress={() => onChange(index)}
            style={{
              flex: 1, alignItems: 'center', justifyContent: 'center',
              borderRadius: 10, zIndex: 1,
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: isSelected }}
          >
            <Text style={{
              fontSize: 14, fontWeight: isSelected ? '600' : '400',
              color: isSelected ? '#FFFFFF' : colors.text.tertiary,
            }}>
              {segment}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
