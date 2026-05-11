import React from 'react';
import { View, Text, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GradientBackground } from '@components/layout/GradientBackground';
import { Header } from '@components/layout/Header';
import { GlassCard } from '@components/glass/GlassCard';
import { useTheme } from '@theme/ThemeContext';

interface AuthScaffoldProps {
  title?: string;
  subtitle?: string;
  showBack?: boolean;
  headerTitle?: string;
  topAccessory?: React.ReactNode;
  topRight?: React.ReactNode;
  headerExtra?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  /**
   * Override the top-left back arrow handler. When omitted, the arrow defaults to
   * `navigation.goBack()`. Pass a custom function for multi-step screens that need
   * to decrement an internal step before leaving.
   */
  onBack?: () => void;
}

export function AuthScaffold({
  title,
  subtitle,
  showBack = false,
  headerTitle,
  topAccessory,
  topRight,
  headerExtra,
  children,
  footer,
  onBack,
}: AuthScaffoldProps) {
  const { colors, fontSize, fontWeight, spacing, screenPadding } = useTheme();

  return (
    <GradientBackground variant="spark">
      <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1 }}>
        {(showBack || headerTitle) && <Header title={headerTitle ?? ''} showBack={showBack} onBack={onBack} />}
        <View style={{ flex: 1, position: 'relative' }}>
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
          >
            <ScrollView
              contentContainerStyle={{
                flexGrow: 1,
                justifyContent: 'center',
                paddingHorizontal: screenPadding,
                paddingVertical: spacing.lg,
              }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {topAccessory}
              <View style={{ position: 'relative' }}>
                <GlassCard variant="elevated" padding={spacing['2xl']} goldAccent style={{ overflow: 'hidden' }}>
                  <View style={{ alignItems: 'center', marginBottom: spacing.lg, position: 'relative', zIndex: 1 }}>
                    {title ? (
                      <>
                        <Text
                          style={{
                            fontSize: fontSize.h2,
                            fontWeight: fontWeight.bold,
                            color: colors.text.primary,
                            textAlign: 'center',
                            letterSpacing: -0.5,
                          }}
                        >
                          {title}
                        </Text>
                        <View
                          style={{
                            width: 48,
                            height: 2,
                            backgroundColor: colors.accent.divider,
                            borderRadius: 1,
                            marginTop: 8,
                            marginBottom: subtitle || headerExtra ? 6 : 0,
                          }}
                        />
                      </>
                    ) : null}
                    {subtitle && (
                      <Text
                        style={{
                          fontSize: fontSize.small,
                          color: colors.text.tertiary,
                          textAlign: 'center',
                          marginTop: 4,
                        }}
                      >
                        {subtitle}
                      </Text>
                    )}
                    {headerExtra && <View style={{ marginTop: spacing.sm }}>{headerExtra}</View>}
                  </View>
                  <View style={{ position: 'relative', zIndex: 1 }}>{children}</View>
                </GlassCard>
                {footer && <View style={{ marginTop: spacing.md }}>{footer}</View>}
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
          {topRight && (
            <View
              pointerEvents="box-none"
              style={{
                position: 'absolute',
                top: spacing.xs,
                right: screenPadding,
                zIndex: 200,
              }}
            >
              {topRight}
            </View>
          )}
        </View>
      </SafeAreaView>
    </GradientBackground>
  );
}
