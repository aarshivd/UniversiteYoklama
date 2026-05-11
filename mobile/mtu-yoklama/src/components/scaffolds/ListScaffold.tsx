import React from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GradientBackground } from '@components/layout/GradientBackground';
import { Header } from '@components/layout/Header';
import { useTheme } from '@theme/ThemeContext';

interface ListScaffoldProps {
  title?: string;
  subtitle?: string;
  showBack?: boolean;
  rightAction?: { icon: React.ReactNode; onPress: () => void; label: string };
  hero?: React.ReactNode;
  filters?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  fab?: React.ReactNode;
}

export function ListScaffold({
  title,
  subtitle,
  showBack = false,
  rightAction,
  hero,
  filters,
  children,
  footer,
  fab,
}: ListScaffoldProps) {
  const { spacing, screenPadding } = useTheme();

  return (
    <GradientBackground variant="spark">
      <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1 }}>
        {(title || showBack || rightAction) && (
          <Header title={title ?? ''} subtitle={subtitle} showBack={showBack} rightAction={rightAction} />
        )}
        {hero && (
          <View style={{ paddingHorizontal: screenPadding, paddingTop: spacing.sm }}>{hero}</View>
        )}
        {filters && (
          <View style={{ paddingHorizontal: screenPadding, paddingVertical: spacing.sm }}>{filters}</View>
        )}
        <View style={{ flex: 1 }}>{children}</View>
        {footer}
        {fab && (
          <View pointerEvents="box-none" style={{ position: 'absolute', bottom: 0, left: 0, right: 0 }}>
            {fab}
          </View>
        )}
      </SafeAreaView>
    </GradientBackground>
  );
}
