import React, { useState, useRef } from 'react';
import {
  View, TextInput, Text, Pressable,
  type KeyboardTypeOptions, type ReturnKeyTypeOptions,
} from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming, interpolate, interpolateColor } from 'react-native-reanimated';
import { Eye, EyeOff } from 'lucide-react-native';
import { useTheme } from '@theme/ThemeContext';
import { useTranslation } from 'react-i18next';

interface GlassInputProps {
  label?: string;
  placeholder: string;
  value: string;
  onChangeText: (text: string) => void;
  error?: string;
  secureTextEntry?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  keyboardType?: KeyboardTypeOptions;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  autoComplete?: string;
  autoCorrect?: boolean;
  editable?: boolean;
  multiline?: boolean;
  maxLength?: number;
  onBlur?: () => void;
  onFocus?: () => void;
  returnKeyType?: ReturnKeyTypeOptions;
  onSubmitEditing?: () => void;
  testID?: string;
}

const AnimatedText = Animated.createAnimatedComponent(Text);

export function GlassInput({
  label,
  placeholder,
  value,
  onChangeText,
  error,
  secureTextEntry = false,
  leftIcon,
  rightIcon,
  keyboardType,
  autoCapitalize = 'none',
  autoComplete,
  autoCorrect = false,
  editable = true,
  multiline = false,
  maxLength,
  onBlur: onBlurProp,
  onFocus: onFocusProp,
  returnKeyType,
  onSubmitEditing,
  testID,
}: GlassInputProps) {
  const { glass, colors } = useTheme();
  const { t } = useTranslation();
  const [isFocused, setIsFocused] = useState(false);
  const [isSecure, setIsSecure] = useState(secureTextEntry);
  const inputRef = useRef<TextInput>(null);

  const labelAnim = useSharedValue(value ? 1 : 0);
  const focusAnim = useSharedValue(0);

  const hasValue = value.length > 0;
  const isLabelFloated = isFocused || hasValue;

  const handleFocus = () => {
    setIsFocused(true);
    labelAnim.value = withTiming(1, { duration: 200 });
    focusAnim.value = withTiming(1, { duration: 200 });
    onFocusProp?.();
  };

  const handleBlur = () => {
    setIsFocused(false);
    if (!hasValue) {
      labelAnim.value = withTiming(0, { duration: 200 });
    }
    focusAnim.value = withTiming(0, { duration: 200 });
    onBlurProp?.();
  };

  const labelStyle = useAnimatedStyle(() => ({
    position: 'absolute' as const,
    left: leftIcon ? 40 : 12,
    top: interpolate(labelAnim.value, [0, 1], [14, -10]),
    fontSize: interpolate(labelAnim.value, [0, 1], [16, 12]),
    backgroundColor: interpolateColor(
      labelAnim.value,
      [0, 0.5, 1],
      ['transparent', 'transparent', colors.input.labelBackground],
    ),
    paddingHorizontal: 6,
    zIndex: 10,
  }));

  const containerBorderStyle = useAnimatedStyle(() => ({
    borderColor: error
      ? colors.status.error.DEFAULT
      : interpolateColor(focusAnim.value, [0, 1], [colors.input.border, colors.input.focusBorder]),
  }));

  const inputContainerStyle = {
    ...glass.input,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    ...(error && glass.inputError),
    ...(leftIcon && { paddingLeft: 44 }),
    ...(rightIcon || secureTextEntry ? { paddingRight: 44 } : {}),
    ...(multiline && { minHeight: 100, alignItems: 'flex-start' as const, paddingTop: 14 }),
  };

  return (
    <View style={{ marginBottom: 16 }}>
      <Animated.View style={[inputContainerStyle, containerBorderStyle]}>
        {label && (
          <AnimatedText
            style={[labelStyle, {
              color: error ? colors.status.error.DEFAULT : isFocused ? colors.input.focusBorder : colors.text.placeholder,
            }]}
          >
            {label}
          </AnimatedText>
        )}

        {leftIcon && (
          <View style={{ position: 'absolute', left: 14, top: 14, zIndex: 5 }}>
            {leftIcon}
          </View>
        )}

        <TextInput
          ref={inputRef}
          value={value}
          onChangeText={onChangeText}
          placeholder={label && !isLabelFloated ? '' : placeholder}
          placeholderTextColor={colors.text.placeholder}
          secureTextEntry={isSecure}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          autoComplete={autoComplete as any}
          autoCorrect={autoCorrect}
          editable={editable}
          multiline={multiline}
          maxLength={maxLength}
          onFocus={handleFocus}
          onBlur={handleBlur}
          returnKeyType={returnKeyType}
          onSubmitEditing={onSubmitEditing}
          style={{
            flex: 1,
            fontSize: 16,
            color: colors.text.primary,
            paddingVertical: 0,
            ...(multiline && { textAlignVertical: 'top' as const }),
          }}
          accessibilityLabel={label || placeholder}
          testID={testID}
        />

        {secureTextEntry && (
          <Pressable
            onPress={() => setIsSecure(!isSecure)}
            style={{ position: 'absolute', right: 14, top: 14 }}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            accessibilityLabel={isSecure ? t('auth.showPassword') : t('auth.hidePassword')}
          >
            {isSecure
              ? <EyeOff size={20} color={colors.text.tertiary} />
              : <Eye size={20} color={colors.text.tertiary} />}
          </Pressable>
        )}

        {rightIcon && !secureTextEntry && (
          <View style={{ position: 'absolute', right: 14, top: 14 }}>
            {rightIcon}
          </View>
        )}
      </Animated.View>

      {error && (
        <Text style={{ color: colors.status.error.DEFAULT, fontSize: 12, marginTop: 4, marginLeft: 4 }}>
          {error}
        </Text>
      )}
    </View>
  );
}
