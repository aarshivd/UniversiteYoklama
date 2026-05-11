import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { CheckCircle2, Info, XCircle } from 'lucide-react-native';
import type { ToastConfig } from 'react-native-toast-message';
import { universityColors } from '@theme/colors';

interface ToastProps {
  text1?: string;
  text2?: string;
}

function ToastBase({ text1, text2, accent, Icon }: ToastProps & { accent: string; Icon: React.ReactNode }) {
  const isAndroid = Platform.OS === 'android';
  const container: object = {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 16,
    borderLeftWidth: 3,
    borderLeftColor: accent,
    minWidth: 240,
    maxWidth: 340,
    backgroundColor: isAndroid ? 'rgba(30,41,59,0.96)' : 'transparent',
    overflow: 'hidden' as const,
  };

  return (
    <View style={container}>
      {!isAndroid && (
        <BlurView intensity={50} tint="dark" style={StyleSheet.absoluteFill} />
      )}
      <View>{Icon}</View>
      <View style={{ flex: 1 }}>
        {text1 && <Text style={styles.text1}>{text1}</Text>}
        {text2 && <Text style={styles.text2}>{text2}</Text>}
      </View>
    </View>
  );
}

export const glassToastConfig: ToastConfig = {
  success: ({ text1, text2 }) => (
    <ToastBase text1={text1} text2={text2} accent="#10B981" Icon={<CheckCircle2 size={20} color="#10B981" />} />
  ),
  error: ({ text1, text2 }) => (
    <ToastBase text1={text1} text2={text2} accent="#F43F5E" Icon={<XCircle size={20} color="#F43F5E" />} />
  ),
  info: ({ text1, text2 }) => (
    <ToastBase text1={text1} text2={text2} accent={universityColors.turquoise} Icon={<Info size={20} color={universityColors.turquoise} />} />
  ),
};

const styles = StyleSheet.create({
  text1: {
    fontSize: 14,
    fontWeight: '600',
    color: '#F1F5F9',
    letterSpacing: -0.2,
  },
  text2: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 2,
  },
});
