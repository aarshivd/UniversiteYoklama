import React from 'react';
import {
  ScrollView, KeyboardAvoidingView, Platform,
  type RefreshControlProps, type StyleProp, type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GradientBackground } from './GradientBackground';

interface SafeScreenProps {
  children: React.ReactNode;
  edges?: ('top' | 'bottom' | 'left' | 'right')[];
  style?: StyleProp<ViewStyle>;
  scrollable?: boolean;
  gradient?: boolean;
  backgroundVariant?: 'animated' | 'aurora' | 'static';
  refreshControl?: React.ReactElement<RefreshControlProps>;
  keyboardAware?: boolean;
}

export function SafeScreen({
  children,
  edges = ['top', 'left', 'right'],
  style,
  scrollable = false,
  gradient = true,
  backgroundVariant = 'animated',
  refreshControl,
  keyboardAware = false,
}: SafeScreenProps) {
  let content: React.ReactNode = children;

  if (scrollable) {
    content = (
      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={refreshControl}
      >
        {children}
      </ScrollView>
    );
  }

  if (keyboardAware) {
    content = (
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        {content}
      </KeyboardAvoidingView>
    );
  }

  const inner = (
    <SafeAreaView edges={edges} style={[{ flex: 1 }, style] as StyleProp<ViewStyle>}>
      {content}
    </SafeAreaView>
  );

  if (gradient) {
    return <GradientBackground variant={backgroundVariant}>{inner}</GradientBackground>;
  }

  return inner;
}
