import React from 'react';
import { View, Text, StyleSheet, SafeAreaView } from 'react-native';
import { WifiOff } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useNetworkStatus } from '@hooks/useNetworkStatus';

/**
 * Network restore tetiklendiğinde useOfflineFlush hook offline kuyruğunu boşaltır.
 * Bu banner sadece offline iken görünür, kullanıcıyı bilgilendirir.
 * Tasarım: mtu-orange tone (offline durum, fakat tehlike değil — bilgilendirme).
 */
export function OfflineBanner(): React.ReactElement | null {
  const { isConnected, isInternetReachable } = useNetworkStatus();
  const { t } = useTranslation();

  const offline = isConnected === false || isInternetReachable === false;
  if (!offline) return null;

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.banner} accessibilityRole="alert" accessibilityLiveRegion="polite">
        <WifiOff color="#fff" size={16} />
        <Text style={styles.text} numberOfLines={2}>
          {t('offline.banner', 'Çevrimdışı — yoklama gönderimi sıraya alınıyor')}
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: '#EA580C',
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#EA580C',
  },
  text: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
});
