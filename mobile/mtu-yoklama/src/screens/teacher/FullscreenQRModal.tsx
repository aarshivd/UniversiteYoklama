import React, { useEffect, useState } from 'react';
import { View, Pressable, Text, useWindowDimensions, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { X, Zap } from 'lucide-react-native';
import { CountdownTimer } from '@components/ui/CountdownTimer';
import QRCode from 'react-native-qrcode-svg';
import {
  useLiveSession,
  useAutoRefreshQrTimer,
} from '@hooks/useTeacherAttendance';

type TeacherStackParamList = {
  FullscreenQR: { sessionId: number; sessionCode: string; qrCodeData: string; endTime: string };
};

type Props = NativeStackScreenProps<TeacherStackParamList, 'FullscreenQR'>;

const AUTO_REFRESH_INTERVAL_MS = 5000;

export default function FullscreenQRModal({ route, navigation }: Props) {
  const { sessionId, qrCodeData: initialQr, endTime: initialEnd } = route.params;
  const { t } = useTranslation();
  const { width, height } = useWindowDimensions();

  // Reactive — live data'dan en güncel QR ve auto-refresh state'i çek
  // SignalR sayesinde başka cihazdan refresh/toggle anında yansır
  const { liveData } = useLiveSession(sessionId);
  const qrCodeData = liveData?.qrCodeData ?? initialQr;
  const endTime = liveData?.endTime ?? initialEnd;
  const autoRefreshEnabled = liveData?.autoRefreshEnabled ?? false;
  const isActive = liveData?.isActive ?? true;

  // Auto-refresh interval — fullscreen modunda da 5sn'de bir refresh tetikler
  // Backend cooldown sayesinde LiveSessionScreen ile çakışsa bile sadece 1 gerçek refresh olur
  useAutoRefreshQrTimer(sessionId, autoRefreshEnabled, isActive);

  // Countdown for next refresh — visual feedback
  const [nextRefreshIn, setNextRefreshIn] = useState(5);
  useEffect(() => {
    if (!autoRefreshEnabled) return;
    let lastTick = Date.now();
    const update = () => {
      const elapsed = Date.now() - lastTick;
      const remaining = Math.max(0, Math.ceil((AUTO_REFRESH_INTERVAL_MS - elapsed) / 1000));
      setNextRefreshIn(remaining);
    };
    update();
    const id = setInterval(update, 250);
    return () => clearInterval(id);
  }, [autoRefreshEnabled, qrCodeData]);

  // qrCodeData değişince counter'ı reset et
  useEffect(() => {
    setNextRefreshIn(5);
  }, [qrCodeData]);

  // Beyaz çerçeve içinde QR; ekran kullanılabilir alanına göre boyutlanır.
  // Yükseklik %62'sine sınırlandırılır ki countdown için yer kalsın.
  const maxBySide = Math.min(width - 48, height * 0.62);
  const qrSize = Math.max(240, Math.min(maxBySide, 520));

  // Close handler — explicit goBack
  const handleClose = () => {
    navigation.goBack();
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <StatusBar barStyle="light-content" backgroundColor="#000" />
      <SafeAreaView style={{ flex: 1 }}>
        {/* Close button — explicit large hit area, top-right */}
        <View style={{ position: 'absolute', top: 12, right: 12, zIndex: 999 }}>
          <Pressable
            onPress={handleClose}
            hitSlop={20}
            style={({ pressed }) => ({
              width: 48, height: 48, borderRadius: 24,
              backgroundColor: pressed ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.22)',
              alignItems: 'center', justifyContent: 'center',
            })}
            accessibilityRole="button"
            accessibilityLabel={t('common.close')}
          >
            <X size={24} color="#FFF" />
          </Pressable>
        </View>

        {/* AUTO 5sn badge — toggle açıkken görünür, sol üstte */}
        {autoRefreshEnabled && (
          <View
            style={{
              position: 'absolute', top: 18, left: 16, zIndex: 999,
              flexDirection: 'row', alignItems: 'center', gap: 8,
              paddingHorizontal: 14, paddingVertical: 8,
              borderRadius: 24, backgroundColor: '#12a7cd',
              shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.3, shadowRadius: 8, elevation: 6,
            }}
          >
            <Zap size={16} color="#FFF" />
            <Text style={{ color: '#FFF', fontWeight: '700', fontSize: 13 }}>
              AUTO 5sn · {nextRefreshIn}s
            </Text>
          </View>
        )}

        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16, gap: 32 }}>
          {/* QR — beyaz çerçeve, padding küçük, yan boşluk olmasın */}
          <View style={{
            padding: 12, backgroundColor: '#FFFFFF', borderRadius: 20,
            shadowColor: '#FFF', shadowOffset: { width: 0, height: 0 },
            shadowOpacity: 0.25, shadowRadius: 24, elevation: 12,
          }}>
            <QRCode
              value={qrCodeData}
              size={qrSize}
              color="#000000"
              backgroundColor="#FFFFFF"
            />
          </View>

          {/* Sadece kalan süre — sessionCode KALDIRILDI (kullanıcı isteği) */}
          <CountdownTimer endTime={endTime} size="lg" showLabel />
        </View>
      </SafeAreaView>
    </View>
  );
}
