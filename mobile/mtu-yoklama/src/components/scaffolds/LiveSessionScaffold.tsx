import React from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GradientBackground } from '@components/layout/GradientBackground';
import { Header } from '@components/layout/Header';
import { useTheme } from '@theme/ThemeContext';

interface LiveSessionScaffoldProps {
  title: string;
  subtitle?: string;
  rightAction?: { icon: React.ReactNode; onPress: () => void; label: string };
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export function LiveSessionScaffold({
  title,
  subtitle,
  rightAction,
  children,
  footer,
}: LiveSessionScaffoldProps) {
  const { spacing, screenPadding } = useTheme();

  return (
    <GradientBackground variant="spark">
      <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1 }}>
        <Header title={title} subtitle={subtitle} showBack rightAction={rightAction} />
        <View style={{ flex: 1, paddingHorizontal: screenPadding, paddingTop: spacing.sm }}>
          {children}
        </View>
        {footer}
      </SafeAreaView>
    </GradientBackground>
  );
}
