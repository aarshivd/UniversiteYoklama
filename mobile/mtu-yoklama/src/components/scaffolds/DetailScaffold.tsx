import React from 'react';
import { View, ScrollView, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GradientBackground } from '@components/layout/GradientBackground';
import { Header } from '@components/layout/Header';
import { useTheme } from '@theme/ThemeContext';

interface DetailScaffoldProps {
  title: string;
  subtitle?: string;
  rightAction?: { icon: React.ReactNode; onPress: () => void; label: string };
  children: React.ReactNode;
  bottomCta?: React.ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
}

export function DetailScaffold({
  title,
  subtitle,
  rightAction,
  children,
  bottomCta,
  refreshing = false,
  onRefresh,
}: DetailScaffoldProps) {
  const { colors, spacing, screenPadding } = useTheme();

  return (
    <GradientBackground variant="spark">
      <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1 }}>
        <Header title={title} subtitle={subtitle} showBack rightAction={rightAction} />
        <View style={{ flex: 1 }}>
          <ScrollView
            contentContainerStyle={{
              paddingHorizontal: screenPadding,
              paddingVertical: spacing.md,
              paddingBottom: bottomCta ? 120 : spacing['2xl'],
              gap: spacing.lg,
            }}
            refreshControl={
              onRefresh ? (
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={onRefresh}
                  tintColor={colors.input.focusBorder}
                />
              ) : undefined
            }
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
          {bottomCta}
        </View>
      </SafeAreaView>
    </GradientBackground>
  );
}
