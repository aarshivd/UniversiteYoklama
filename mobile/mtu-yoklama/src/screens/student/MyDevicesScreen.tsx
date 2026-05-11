/**
 * MyDevicesScreen — Öğrenci self-service cihaz yönetimi (mobile).
 * Web tarafıyla bire bir paritedir: GET /devices/my-devices + DELETE /devices/my-devices/{source}/{id}.
 *
 * Sektör pattern: Ziraat "Cihaz Eşleme Listesi" + Google "Trusted Devices".
 */

import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, Pressable, RefreshControl, ScrollView, ActivityIndicator } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { Smartphone, Monitor, Globe, ShieldCheck, Trash2, Info, Clock, CheckCircle2, XCircle } from 'lucide-react-native';
import Toast from 'react-native-toast-message';
import { FormScaffold } from '@components/scaffolds/FormScaffold';
import { GlassCard } from '@components/glass/GlassCard';
import { GlassButton } from '@components/glass/GlassButton';
import { ProgressBar } from '@components/ui/ProgressBar';
import { useTheme } from '@theme/ThemeContext';
import { devicesApi, type MyDevice } from '@services/api/devicesApi';
import { deviceApi } from '@services/api/deviceApi';
import { useBiometricStepUp } from '@hooks/useBiometricStepUp';
import type { DeviceChangeQuota, DeviceChangeRequest, DeviceChangeRequestStatus } from '@/types/device.types';

function platformIconFor(platform?: string) {
  if (!platform) return Globe;
  const p = platform.toLowerCase();
  if (p.includes('mobile')) return Smartphone;
  if (p.includes('web')) return Monitor;
  return Globe;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function deviceLabel(d: MyDevice): string {
  if (d.deviceName) return d.deviceName;
  if (!d.userAgent) return 'Bilinmeyen Cihaz';
  const ua = d.userAgent;
  let browser = 'Tarayıcı';
  if (ua.includes('Edg/') || ua.includes('Edge/')) browser = 'Edge';
  else if (ua.includes('Firefox/')) browser = 'Firefox';
  else if (ua.includes('Chrome/')) browser = 'Chrome';
  else if (ua.includes('Safari/')) browser = 'Safari';
  let os = 'Bilinmeyen';
  if (ua.includes('Windows')) os = 'Windows';
  else if (ua.includes('Mac')) os = 'macOS';
  else if (ua.includes('Android')) os = 'Android';
  else if (ua.includes('iPhone') || ua.includes('iPad')) os = 'iOS';
  else if (ua.includes('Linux')) os = 'Linux';
  return `${browser} - ${os}`;
}

export default function MyDevicesScreen() {
  const { t } = useTranslation();
  const { colors, fontSize: fs, fontWeight: fw, spacing } = useTheme();
  const { requireBiometry } = useBiometricStepUp();

  const [devices, setDevices] = useState<MyDevice[]>([]);
  const [quota, setQuota] = useState<DeviceChangeQuota | null>(null);
  const [requests, setRequests] = useState<DeviceChangeRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [confirmKey, setConfirmKey] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      // Tüm veriler paralel yüklenir; herhangi biri fail olsa diğerleri görünür kalır
      const [devicesRes, quotaRes, requestsRes] = await Promise.all([
        devicesApi.getMyDevices(),
        deviceApi.getQuota().catch(() => null),
        deviceApi.getMyRequests(1, 5).catch(() => [] as DeviceChangeRequest[]),
      ]);
      setDevices(devicesRes);
      setQuota(quotaRes);
      setRequests(requestsRes);
    } catch {
      Toast.show({ type: 'error', text1: t('common.fileOpenError') });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [t]);

  // Self-service kota dolu mu? Kontrol backend tarafında da var,
  // UI tarafında preventif disable + uyarı için.
  const selfServiceExhausted = quota ? !quota.canDeactivateSelfService : false;

  useEffect(() => {
    void load();
  }, [load]);

  // Web'de yeni cihaz eklenince mobile'a yansısın diye ekrana her dönüldüğünde refresh.
  // (Önceki davranış: 30sn cache'li → web↔mobile cihaz sayısı uyumsuzluğu yaşanıyordu.)
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const handleDeactivate = async (d: MyDevice) => {
    const ok = await requireBiometry('device_deactivate', { strict: true });
    if (!ok) return;

    const key = `${d.source}-${d.id}`;
    setBusyKey(key);
    try {
      await devicesApi.deactivateMyDevice(d.source, d.id);
      setDevices((prev) => prev.filter((x) => `${x.source}-${x.id}` !== key));
      setConfirmKey(null);
      Toast.show({ type: 'success', text1: t('settings.deviceDeactivated') });
    } catch {
      Toast.show({ type: 'error', text1: t('errors.unknownError') });
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <FormScaffold title={t('settings.myDevices')} showBack>
      <ScrollView
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void load();
            }}
          />
        }
        contentContainerStyle={{ gap: spacing.md }}
      >
        <Text style={{ fontSize: fs.small, color: colors.text.tertiary, marginHorizontal: 4 }}>
          {t('settings.myDevicesDesc')}
        </Text>

        {/* Semester quota banner — yeni iş kuralı */}
        {quota && (
          <GlassCard
            style={{
              borderColor: selfServiceExhausted
                ? colors.status.warning?.DEFAULT ?? '#F59E0B'
                : colors.input.focusBorder,
              borderWidth: 1,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm }}>
              <Info
                size={18}
                color={
                  selfServiceExhausted
                    ? colors.status.warning?.DEFAULT ?? '#F59E0B'
                    : colors.input.focusBorder
                }
                style={{ marginTop: 2 }}
              />
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.text.primary, fontWeight: fw.semibold, marginBottom: 6 }}>
                  {t('device.semesterQuota')}
                  {quota.currentSemesterName ? ` — ${quota.currentSemesterName}` : ''}
                </Text>
                {/* Self-service kotası — progress bar */}
                <View style={{ marginBottom: 8 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                    <Text style={{ fontSize: fs.small, color: colors.text.secondary }}>
                      {t('device.selfServiceQuota')}
                    </Text>
                    <Text style={{ fontSize: fs.small, color: colors.text.primary, fontWeight: fw.medium }}>
                      {quota.selfServiceCount} / {quota.selfServiceLimit}
                    </Text>
                  </View>
                  <ProgressBar
                    progress={
                      quota.selfServiceLimit > 0
                        ? (quota.selfServiceCount / quota.selfServiceLimit) * 100
                        : 0
                    }
                    height={5}
                  />
                </View>

                {/* Cihaz değişiklik talebi kotası — progress bar */}
                <View>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                    <Text style={{ fontSize: fs.small, color: colors.text.secondary }}>
                      {t('device.changeRequestQuota')}
                    </Text>
                    <Text style={{ fontSize: fs.small, color: colors.text.primary, fontWeight: fw.medium }}>
                      {quota.changeRequestCount} / {quota.changeRequestLimit}
                    </Text>
                  </View>
                  <ProgressBar
                    progress={
                      quota.changeRequestLimit > 0
                        ? (quota.changeRequestCount / quota.changeRequestLimit) * 100
                        : 0
                    }
                    height={5}
                  />
                </View>
                {selfServiceExhausted && (
                  <Text
                    style={{
                      fontSize: 11,
                      color: colors.status.warning?.dark ?? '#92400E',
                      marginTop: 8,
                      lineHeight: 16,
                    }}
                  >
                    {t('device.selfServiceQuotaExceeded')}
                  </Text>
                )}
              </View>
            </View>
          </GlassCard>
        )}

        {loading && (
          <View style={{ paddingVertical: spacing.xl, alignItems: 'center' }}>
            <ActivityIndicator color={colors.input.focusBorder} />
          </View>
        )}

        {!loading && devices.length === 0 && (
          <GlassCard>
            <Text style={{ color: colors.text.tertiary, textAlign: 'center' }}>
              {t('settings.noDevicesRegistered')}
            </Text>
          </GlassCard>
        )}

        {devices.map((d) => {
          const Icon = platformIconFor(d.platform);
          const key = `${d.source}-${d.id}`;
          const isConfirming = confirmKey === key;
          const isBusy = busyKey === key;
          return (
            <GlassCard key={key}>
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm }}>
                <View
                  style={{
                    padding: 8,
                    borderRadius: 8,
                    backgroundColor: colors.glass.backgroundMedium,
                  }}
                >
                  <Icon size={20} color={colors.input.focusBorder} />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                    <Text style={{ color: colors.text.primary, fontWeight: fw.semibold }}>
                      {deviceLabel(d)}
                    </Text>
                    {d.isHardwareBacked && (
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 4,
                          backgroundColor: colors.status.success.light,
                          borderRadius: 8,
                          paddingHorizontal: 6,
                          paddingVertical: 2,
                        }}
                      >
                        <ShieldCheck size={12} color={colors.status.success.dark} />
                        <Text
                          style={{
                            fontSize: 10,
                            color: colors.status.success.dark,
                            fontWeight: fw.semibold,
                          }}
                        >
                          {d.securityLevel ?? 'HW'}
                        </Text>
                      </View>
                    )}
                    {d.platform && (
                      <View
                        style={{
                          backgroundColor: colors.glass.backgroundMedium,
                          borderRadius: 8,
                          paddingHorizontal: 6,
                          paddingVertical: 2,
                        }}
                      >
                        <Text style={{ fontSize: 10, color: colors.text.tertiary }}>{d.platform}</Text>
                      </View>
                    )}
                  </View>
                  <Text style={{ fontSize: 11, color: colors.text.tertiary, marginTop: 4 }}>
                    {t('settings.registeredAt')}: {formatDate(d.registeredAt)}
                  </Text>
                  <Text style={{ fontSize: 11, color: colors.text.tertiary }}>
                    {t('settings.lastSeenAt')}: {formatDate(d.lastSeenAt)}
                  </Text>
                </View>
              </View>

              <View style={{ marginTop: spacing.sm }}>
                {isConfirming ? (
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <GlassButton
                      title={isBusy ? '...' : t('settings.confirmRemove')}
                      onPress={() => void handleDeactivate(d)}
                      variant="danger"
                      size="sm"
                      disabled={isBusy}
                      style={{ flex: 1 }}
                    />
                    <GlassButton
                      title={t('common.cancel')}
                      onPress={() => setConfirmKey(null)}
                      variant="ghost"
                      size="sm"
                      disabled={isBusy}
                      style={{ flex: 1 }}
                    />
                  </View>
                ) : (
                  <Pressable
                    onPress={() => !selfServiceExhausted && setConfirmKey(key)}
                    disabled={selfServiceExhausted}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                      paddingVertical: 8,
                      borderRadius: 8,
                      backgroundColor: selfServiceExhausted
                        ? colors.glass.backgroundMedium
                        : colors.status.error.light,
                      opacity: selfServiceExhausted ? 0.55 : 1,
                    }}
                  >
                    <Trash2
                      size={14}
                      color={selfServiceExhausted ? colors.text.tertiary : colors.status.error.dark}
                    />
                    <Text
                      style={{
                        color: selfServiceExhausted ? colors.text.tertiary : colors.status.error.dark,
                        fontWeight: fw.medium,
                        fontSize: fs.small,
                      }}
                    >
                      {selfServiceExhausted ? t('device.quotaFull') : t('settings.removeDevice')}
                    </Text>
                  </Pressable>
                )}
              </View>
            </GlassCard>
          );
        })}

        {/* Talep Geçmişi — son 5 talep, status icon + tarih */}
        {!loading && requests.length > 0 && (
          <>
            <Text
              style={{
                fontSize: fs.small,
                color: colors.text.tertiary,
                marginTop: spacing.sm,
                marginHorizontal: 4,
              }}
            >
              {t('device.requestHistory')}
            </Text>
            {requests.slice(0, 5).map((req) => (
              <RequestRow key={req.id} req={req} colors={colors} fs={fs} fw={fw} t={t} />
            ))}
          </>
        )}
      </ScrollView>
    </FormScaffold>
  );
}

// ─────────────────────────────────────────────────────────────────────
// Talep satırı — status iconu + sebep + tarih
// ─────────────────────────────────────────────────────────────────────
function RequestRow({
  req,
  colors,
  fs,
  fw,
  t,
}: {
  req: DeviceChangeRequest;
  colors: ReturnType<typeof useTheme>['colors'];
  fs: ReturnType<typeof useTheme>['fontSize'];
  fw: ReturnType<typeof useTheme>['fontWeight'];
  t: ReturnType<typeof useTranslation>['t'];
}) {
  const { Icon, color } = statusIcon(req.status, colors);
  return (
    <GlassCard>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Icon size={18} color={color} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.text.primary, fontWeight: fw.medium }} numberOfLines={1}>
            {req.reason ?? '—'}
          </Text>
          <Text style={{ color: colors.text.tertiary, fontSize: fs.small, marginTop: 2 }}>
            {new Date(req.requestedAt).toLocaleDateString('tr-TR', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })}
          </Text>
        </View>
        <Text style={{ color, fontSize: 11, fontWeight: fw.semibold }}>
          {t(`device.status.${req.status.toLowerCase()}`, { defaultValue: req.status })}
        </Text>
      </View>
    </GlassCard>
  );
}

function statusIcon(
  status: DeviceChangeRequestStatus,
  colors: ReturnType<typeof useTheme>['colors'],
): { Icon: typeof CheckCircle2; color: string } {
  switch (status) {
    case 'Approved':
      return { Icon: CheckCircle2, color: colors.status.success.DEFAULT };
    case 'Rejected':
    case 'Cancelled':
      return { Icon: XCircle, color: colors.status.error.DEFAULT };
    case 'Pending':
    default:
      return { Icon: Clock, color: colors.status.warning?.DEFAULT ?? '#F59E0B' };
  }
}
