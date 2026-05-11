import React from 'react';
import { ScrollView, KeyboardAvoidingView, Platform, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GradientBackground } from '@components/layout/GradientBackground';
import { Header } from '@components/layout/Header';
import { useTheme } from '@theme/ThemeContext';

interface FormScaffoldProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  children: React.ReactNode;
  stickyFooter?: React.ReactNode;
}

export function FormScaffold({
  title,
  subtitle,
  showBack = true,
  children,
  stickyFooter,
}: FormScaffoldProps) {
  const { spacing, screenPadding } = useTheme();

  return (
    <GradientBackground variant="spark">
      <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1 }}>
        <Header title={title} subtitle={subtitle} showBack={showBack} />
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
        >
          <ScrollView
            contentContainerStyle={{
              paddingHorizontal: screenPadding,
              paddingVertical: spacing.md,
              paddingBottom: stickyFooter ? 120 : spacing['2xl'],
              gap: spacing.md,
            }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
          {stickyFooter && <View>{stickyFooter}</View>}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </GradientBackground>
  );
}
