import React from 'react';
import { View, ScrollView, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GradientBackground } from '@components/layout/GradientBackground';
import { useTheme } from '@theme/ThemeContext';

interface DashboardScaffoldProps {
  hero?: React.ReactNode;
  children: React.ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  bottomInset?: number;
}

export function DashboardScaffold({
  hero,
  children,
  refreshing = false,
  onRefresh,
  bottomInset = 0,
}: DashboardScaffoldProps) {
  const { colors, spacing, screenPadding, tabBarHeight, tabBarMargin } = useTheme();

  return (
    <GradientBackground variant="spark">
      <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={{
            paddingHorizontal: screenPadding,
            paddingTop: spacing.md,
            // Tab bar floating: tabBarHeight + tabBarMargin (her iki taraf) + ekstra nefes
            paddingBottom: bottomInset + tabBarHeight + tabBarMargin * 2 + spacing.lg,
            gap: spacing.md,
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
          {hero}
          <View style={{ gap: spacing.lg }}>{children}</View>
        </ScrollView>
      </SafeAreaView>
    </GradientBackground>
  );
}
