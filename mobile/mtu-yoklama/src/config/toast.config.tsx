import React from 'react';
import { View, Text } from 'react-native';
import type { BaseToastProps } from 'react-native-toast-message';
import { CheckCircle2, XCircle, AlertTriangle, Info } from 'lucide-react-native';
import { useTheme } from '@theme/ThemeContext';
import { mtuTurquoise, mtuGold, mtuNavy } from '@theme/colors';

type ToastVariant = 'success' | 'error' | 'warning' | 'info';

interface VariantSpec {
  accent: string;
  Icon: typeof CheckCircle2;
}

const VARIANTS: Record<ToastVariant, VariantSpec> = {
  success: { accent: mtuTurquoise[500], Icon: CheckCircle2 },
  error: { accent: '#DC2626', Icon: XCircle },
  warning: { accent: mtuGold[500], Icon: AlertTriangle },
  info: { accent: mtuNavy[500], Icon: Info },
};

interface CustomToastProps extends BaseToastProps {
  variant: ToastVariant;
}

function CustomToast({ variant, text1, text2 }: CustomToastProps) {
  const { colors, isDark } = useTheme();
  const { accent, Icon } = VARIANTS[variant];

  const background = isDark ? 'rgba(14, 17, 35, 0.96)' : 'rgba(255, 255, 255, 0.97)';
  const titleColor = colors.text.primary;
  const bodyColor = colors.text.secondary;
  const borderColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(14,17,35,0.06)';

  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={{
        marginHorizontal: 16,
        marginTop: 8,
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 12,
        paddingVertical: 14,
        paddingHorizontal: 16,
        borderRadius: 14,
        borderLeftWidth: 4,
        borderLeftColor: accent,
        borderTopWidth: 1,
        borderRightWidth: 1,
        borderBottomWidth: 1,
        borderTopColor: borderColor,
        borderRightColor: borderColor,
        borderBottomColor: borderColor,
        backgroundColor: background,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: isDark ? 0.4 : 0.15,
        shadowRadius: 12,
        elevation: 6,
      }}
    >
      <View style={{ marginTop: 2 }}>
        <Icon size={20} color={accent} />
      </View>
      <View style={{ flex: 1 }}>
        {text1 ? (
          <Text style={{ fontSize: 14, fontWeight: '700', color: titleColor }} numberOfLines={1}>
            {text1}
          </Text>
        ) : null}
        {text2 ? (
          <Text
            style={{ fontSize: 13, color: bodyColor, marginTop: text1 ? 2 : 0, lineHeight: 18 }}
            numberOfLines={3}
          >
            {text2}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

export const toastConfig = {
  success: (props: BaseToastProps) => <CustomToast {...props} variant="success" />,
  error: (props: BaseToastProps) => <CustomToast {...props} variant="error" />,
  warning: (props: BaseToastProps) => <CustomToast {...props} variant="warning" />,
  info: (props: BaseToastProps) => <CustomToast {...props} variant="info" />,
};
