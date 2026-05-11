import React from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Header } from '@components/layout/Header';
import { useTheme } from '@theme/ThemeContext';

interface ScannerScaffoldProps {
  title?: string;
  showBack?: boolean;
  cameraNode: React.ReactNode;
  overlay?: React.ReactNode;
  bottomControls?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function ScannerScaffold({
  title,
  showBack = true,
  cameraNode,
  overlay,
  bottomControls,
  style,
}: ScannerScaffoldProps) {
  const { colors } = useTheme();

  return (
    <View style={[{ flex: 1, backgroundColor: '#000' }, style]}>
      {cameraNode}
      <SafeAreaView edges={['top', 'left', 'right']} style={{ position: 'absolute', top: 0, left: 0, right: 0 }}>
        {(title || showBack) && (
          <View style={{ backgroundColor: 'rgba(0,0,0,0.35)' }}>
            <Header title={title ?? ''} showBack={showBack} />
          </View>
        )}
      </SafeAreaView>
      {overlay && (
        <View pointerEvents="box-none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
          {overlay}
        </View>
      )}
      {bottomControls && (
        <SafeAreaView edges={['bottom', 'left', 'right']} style={{ position: 'absolute', bottom: 0, left: 0, right: 0 }}>
          {bottomControls}
        </SafeAreaView>
      )}
    </View>
  );
}
