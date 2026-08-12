import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, Pressable, StyleSheet, Platform } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  Camera,
  useCameraDevice,
  useCameraFormat,
  useCodeScanner,
} from 'react-native-vision-camera';
import { CheckCircle2, XCircle, Loader, Flashlight, ScanLine, ZapOff, MapPin, AlertTriangle } from 'lucide-react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  FadeIn,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import Toast from 'react-native-toast-message';
import { ScannerScaffold } from '@components/scaffolds/ScannerScaffold';
import { ListScaffold } from '@components/scaffolds/ListScaffold';
import { GlassCard } from '@components/glass/GlassCard';
import { GlassButton } from '@components/glass/GlassButton';
import { useTheme } from '@theme/ThemeContext';
import { attendanceApi } from '@services/api/attendanceApi';
import { locationService } from '@services/location/locationService';
import { isMockLocation } from '@services/security/mockDetector';
import { useNextUpcomingSession } from '@hooks/useNextUpcomingSession';
import { haversineDistance } from '@/utils/haversine';

type ScanState = 'idle' | 'processing' | 'success' | 'error';

const FRAME_SIZE = 280;
const ZOOM_LEVELS = [1, 2, 3] as const;

export default function QRScannerScreen() {
  const { t } = useTranslation();
  const { colors, fontSize: fs, fontWeight: fw, withOpacity } = useTheme();

  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [torch, setTorch] = useState<'off' | 'on'>('off');
  const [scanState, setScanState] = useState<ScanState>('idle');
  const [resultMessage, setResultMessage] = useState('');
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const lastScannedAt = useRef<number>(0);
  const cameraRef = useRef<Camera>(null);

  const { nextSession } = useNextUpcomingSession();
  const [studentLocation, setStudentLocation] = useState<{ latitude: number; longitude: number } | null>(null);

  useEffect(() => {
    let mounted = true;
    locationService
      .getCurrentLocation()
      .then((loc) => {
        if (mounted) setStudentLocation({ latitude: loc.latitude, longitude: loc.longitude });
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const distanceInfo = useMemo(() => {
    if (!studentLocation || !nextSession?.latitude || !nextSession?.longitude) return null;
    const distance = Math.round(
      haversineDistance(
        studentLocation.latitude,
        studentLocation.longitude,
        Number(nextSession.latitude),
        Number(nextSession.longitude),
      ),
    );
    const tolerance = nextSession.tolerance ?? 50;
    return { distance, tolerance, isInRange: distance <= tolerance };
  }, [studentLocation, nextSession?.latitude, nextSession?.longitude, nextSession?.tolerance]);

  const device = useCameraDevice('back');

  // 3-5m mesafedeki QR kodları okumak için yüksek çözünürlüklü format seç.
  // 1920x1080 minimum — küçük QR pikselleri net algılanır.
  const format = useCameraFormat(device, [
    { videoResolution: { width: 1920, height: 1080 } },
    { photoResolution: { width: 1920, height: 1080 } },
    { fps: 30 },
  ]);

  // Cihazın gerçek zoom yetenekleri (genel: minZoom=1, maxZoom 8-10x)
  const minZoom = device?.minZoom ?? 1;
  const maxZoom = Math.min(device?.maxZoom ?? 10, 5); // 5x üstü kullanışsız

  const cameraZoom = useMemo(() => {
    return Math.max(minZoom, Math.min(zoomLevel, maxZoom));
  }, [zoomLevel, minZoom, maxZoom]);

  useEffect(() => {
    void (async () => {
      const perm = await Camera.requestCameraPermission();
      setHasPermission(perm === 'granted');
    })();
  }, []);

  // Sürekli yukarı-aşağı hareket eden tarama çizgisi (modern hava)
  const scanLineY = useSharedValue(0);
  useEffect(() => {
    if (scanState !== 'idle') {
      cancelAnimation(scanLineY);
      return;
    }
    scanLineY.value = 0;
    scanLineY.value = withRepeat(
      withTiming(FRAME_SIZE - 4, { duration: 2200, easing: Easing.inOut(Easing.cubic) }),
      -1,
      true,
    );
    return () => cancelAnimation(scanLineY);
  }, [scanState, scanLineY]);

  const scanLineStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: scanLineY.value }],
  }));

  const handleScan = useCallback(
    async (qrData: string) => {
      const now = Date.now();
      if (now - lastScannedAt.current < 3000) return;
      if (scanState === 'processing') return;
      lastScannedAt.current = now;
      setScanState('processing');

      try {
        const location = await locationService.getCurrentLocation();
        const mocked = Platform.OS === 'android' ? isMockLocation(location) : false;

        if (mocked) {
          setResultMessage(t('attendance.mockLocationError'));
          setScanState('error');
          Toast.show({ type: 'error', text1: t('attendance.mockLocationError') });
          setTimeout(() => setScanState('idle'), 3000);
          return;
        }

        const res = await attendanceApi.submit({
          qrCodeData: qrData,
          locationLatitude: location.latitude,
          locationLongitude: location.longitude,
          locationMocked: false,
          locationAccuracy: (location as { accuracy?: number }).accuracy,
        });

        if (!('queued' in res)) {
          const blockSize = res.blockSize ?? 1;
          const blockSubtitle = blockSize > 1 && res.blockTimeRanges && res.blockTimeRanges.length > 0
            ? `Bu QR ile ${blockSize} oturum (${res.blockTimeRanges[0]?.startTime?.split('T')[1]?.slice(0, 5) ?? ''}-${res.blockTimeRanges[res.blockTimeRanges.length - 1]?.endTime?.split('T')[1]?.slice(0, 5) ?? ''}) için kaydedildi.`
            : null;

          const subtitle =
            res.isLocationValid === false
              ? t('attendance.locationOutsideClass', {
                  distance: Math.round(res.distanceFromClassroom ?? 0),
                })
              : t('attendance.waitingForFinalization');

          const fullMessage = blockSubtitle
            ? `${t('attendance.attendanceRecorded')}\n${blockSubtitle}\n${subtitle}`
            : `${t('attendance.attendanceRecorded')}\n${subtitle}`;

          setResultMessage(fullMessage);
          setScanState('success');
          Toast.show({
            type: 'success',
            text1: t('attendance.attendanceRecorded'),
            text2: blockSubtitle ?? t('attendance.waitingForFinalization'),
            visibilityTime: blockSubtitle ? 4500 : 2500,
          });
        } else {
          setResultMessage(t('attendance.attendanceFailed'));
          setScanState('error');
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : t('attendance.attendanceFailed');
        setResultMessage(msg);
        setScanState('error');
        Toast.show({ type: 'error', text1: msg });
      } finally {
        setTimeout(() => setScanState('idle'), 5000);
      }
    },
    [scanState, t],
  );

  const codeScanner = useCodeScanner({
    codeTypes: ['qr'],
    onCodeScanned: (codes) => {
      const value = codes[0]?.value;
      if (value && scanState === 'idle') {
        void handleScan(value);
      }
    },
  });

  const handleTapToFocus = useCallback(async (x: number, y: number) => {
    if (!cameraRef.current) return;
    try {
      await cameraRef.current.focus({ x, y });
    } catch {
      // Bazı cihazlar focus desteklemez — sessiz geç
    }
  }, []);

  if (hasPermission === null) {
    return (
      <ListScaffold title={t('courses.qrScan')}>
        <View style={styles.center}>
          <Text style={{ color: colors.text.tertiary }}>{t('common.loading')}</Text>
        </View>
      </ListScaffold>
    );
  }

  if (hasPermission === false) {
    return (
      <ListScaffold title={t('courses.qrScan')}>
        <View style={[styles.center, { paddingHorizontal: 20 }]}>
          <GlassCard style={{ alignItems: 'center' }}>
            <Text style={{ color: colors.text.primary, fontWeight: fw.semibold, marginBottom: 8 }}>
              {t('auth.cameraPermissionRequired')}
            </Text>
            <Text
              style={{
                color: colors.text.tertiary,
                fontSize: fs.small,
                textAlign: 'center',
                marginBottom: 16,
              }}
            >
              {t('auth.cameraPermissionDesc')}
            </Text>
            <GlassButton
              title={t('common.retry')}
              onPress={async () => {
                const perm = await Camera.requestCameraPermission();
                setHasPermission(perm === 'granted');
              }}
              fullWidth
            />
          </GlassCard>
        </View>
      </ListScaffold>
    );
  }

  if (!device) {
    return (
      <ListScaffold title={t('courses.qrScan')}>
        <View style={styles.center}>
          <Text style={{ color: colors.text.tertiary }}>{t('attendance.noCameraDevice')}</Text>
        </View>
      </ListScaffold>
    );
  }

  const accentColor =
    scanState === 'success'
      ? colors.status.success.DEFAULT
      : scanState === 'error'
        ? colors.status.error.DEFAULT
        : '#FFFFFF';

  return (
    <ScannerScaffold
      title={t('courses.qrScan')}
      showBack={false}
      cameraNode={
        <Camera
          ref={cameraRef}
          style={StyleSheet.absoluteFill}
          device={device}
          isActive={scanState === 'idle'}
          codeScanner={codeScanner}
          torch={torch}
          format={format}
          zoom={cameraZoom}
          enableZoomGesture
          lowLightBoost={device.supportsLowLightBoost}
          videoStabilizationMode={
            format?.videoStabilizationModes?.includes('cinematic') ? 'cinematic' : 'auto'
          }
        />
      }
      overlay={
        <>
          {/* Karartılmış mask (frame dışı) */}
          <View style={styles.maskRow}>
            <View style={styles.maskFill} />
          </View>
          <View style={styles.maskMiddle}>
            <View style={styles.maskFill} />
            <Pressable
              onPress={(e) => {
                const { locationX, locationY } = e.nativeEvent;
                handleTapToFocus(locationX, locationY);
              }}
              style={[styles.frame, { width: FRAME_SIZE, height: FRAME_SIZE }]}
            >
              {/* 4 köşe L-bracket */}
              <View style={[styles.corner, styles.cornerTL, { borderColor: accentColor }]} />
              <View style={[styles.corner, styles.cornerTR, { borderColor: accentColor }]} />
              <View style={[styles.corner, styles.cornerBL, { borderColor: accentColor }]} />
              <View style={[styles.corner, styles.cornerBR, { borderColor: accentColor }]} />

              {/* Animated scan line */}
              {scanState === 'idle' && (
                <Animated.View style={[styles.scanLineWrap, scanLineStyle]}>
                  <LinearGradient
                    colors={[
                      'transparent',
                      withOpacity(colors.input.focusBorder, 0.7),
                      withOpacity(colors.input.focusBorder, 1),
                      withOpacity(colors.input.focusBorder, 0.7),
                      'transparent',
                    ]}
                    start={{ x: 0, y: 0.5 }}
                    end={{ x: 1, y: 0.5 }}
                    style={styles.scanLine}
                  />
                </Animated.View>
              )}
            </Pressable>
            <View style={styles.maskFill} />
          </View>
          <View style={styles.maskRow}>
            <View style={styles.maskFill} />
          </View>

          {/* Mesafe preview (sadece idle + nextSession + koordinatlar varken) */}
          {scanState === 'idle' && distanceInfo && nextSession && (
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                top: 24,
                left: 16,
                right: 16,
                alignItems: 'center',
                zIndex: 10,
              }}
            >
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: 12,
                  backgroundColor: distanceInfo.isInRange
                    ? 'rgba(16,185,129,0.18)'
                    : 'rgba(245,158,11,0.20)',
                  borderWidth: 1,
                  borderColor: distanceInfo.isInRange
                    ? 'rgba(16,185,129,0.55)'
                    : 'rgba(245,158,11,0.65)',
                }}
              >
                {distanceInfo.isInRange ? (
                  <MapPin size={14} color="#10b981" />
                ) : (
                  <AlertTriangle size={14} color="#f59e0b" />
                )}
                <View>
                  <Text style={{ color: '#FFF', fontSize: 12, fontWeight: '700' }}>
                    {nextSession.classroomName}
                    {nextSession.buildingName ? ` · ${nextSession.buildingName}` : ''}
                  </Text>
                  <Text style={{ color: '#FFF', fontSize: 11, opacity: 0.85, marginTop: 1 }}>
                    {distanceInfo.isInRange
                      ? t('classroom.distanceOk', {
                          distance: distanceInfo.distance,
                          tolerance: distanceInfo.tolerance,
                        })
                      : t('classroom.distanceFar', { distance: distanceInfo.distance })}
                  </Text>
                </View>
              </View>
            </View>
          )}

          {/* Sonuç overlay */}
          {scanState !== 'idle' && (
            <Animated.View
              entering={FadeIn.duration(180)}
              style={[styles.resultOverlay, { backgroundColor: 'rgba(8,12,28,0.78)' }]}
            >
              {scanState === 'processing' && (
                <View style={{ alignItems: 'center' }}>
                  <Loader size={48} color={colors.input.focusBorder} />
                  <Text
                    style={{
                      color: '#FFF',
                      marginTop: 12,
                      fontSize: fs.body,
                      fontWeight: fw.semibold,
                    }}
                  >
                    {t('common.loading')}
                  </Text>
                </View>
              )}
              {scanState === 'success' && (
                <View style={{ alignItems: 'center', paddingHorizontal: 24 }}>
                  <View
                    style={{
                      width: 80,
                      height: 80,
                      borderRadius: 40,
                      backgroundColor: withOpacity(colors.status.success.DEFAULT, 0.18),
                      borderWidth: 1.5,
                      borderColor: withOpacity(colors.status.success.DEFAULT, 0.5),
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <CheckCircle2 size={48} color={colors.status.success.DEFAULT} strokeWidth={2} />
                  </View>
                  <Text
                    style={{
                      color: '#FFF',
                      marginTop: 16,
                      fontSize: fs.body,
                      fontWeight: fw.semibold,
                      textAlign: 'center',
                      lineHeight: 22,
                    }}
                  >
                    {resultMessage}
                  </Text>
                </View>
              )}
              {scanState === 'error' && (
                <View style={{ alignItems: 'center', paddingHorizontal: 24 }}>
                  <View
                    style={{
                      width: 80,
                      height: 80,
                      borderRadius: 40,
                      backgroundColor: withOpacity(colors.status.error.DEFAULT, 0.18),
                      borderWidth: 1.5,
                      borderColor: withOpacity(colors.status.error.DEFAULT, 0.5),
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <XCircle size={48} color={colors.status.error.DEFAULT} strokeWidth={2} />
                  </View>
                  <Text
                    style={{
                      color: '#FFF',
                      marginTop: 16,
                      fontSize: fs.body,
                      fontWeight: fw.semibold,
                      textAlign: 'center',
                      lineHeight: 22,
                    }}
                  >
                    {resultMessage}
                  </Text>
                </View>
              )}
            </Animated.View>
          )}
        </>
      }
      bottomControls={
        <LinearGradient
          colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.55)', 'rgba(0,0,0,0.85)']}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={[styles.bottomBar, { paddingBottom: Platform.OS === 'ios' ? 100 : 80 }]}
        >
          {/* Hint */}
          <View style={styles.hintRow}>
            <ScanLine size={16} color={withOpacity('#FFFFFF', 0.85)} />
            <Text
              style={{
                color: '#FFF',
                fontSize: fs.small,
                textAlign: 'center',
                marginLeft: 8,
                flex: 1,
              }}
            >
              {t('attendance.qrScanHint')}
            </Text>
          </View>

          {/* Zoom + Torch */}
          <View style={styles.controlRow}>
            {/* Zoom pills */}
            <View style={styles.zoomGroup}>
              {ZOOM_LEVELS.filter((z) => z <= maxZoom).map((z) => {
                const active = zoomLevel === z;
                return (
                  <Pressable
                    key={z}
                    onPress={() => setZoomLevel(z)}
                    style={[
                      styles.zoomPill,
                      {
                        backgroundColor: active
                          ? withOpacity('#FFFFFF', 0.2)
                          : withOpacity('#FFFFFF', 0.06),
                        borderColor: active
                          ? withOpacity('#FFFFFF', 0.55)
                          : withOpacity('#FFFFFF', 0.18),
                      },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={`Zoom ${z}x`}
                  >
                    <Text
                      style={{
                        color: '#FFF',
                        fontSize: fs.small,
                        fontWeight: active ? fw.bold : fw.semibold,
                      }}
                    >
                      {z}×
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Torch */}
            <Pressable
              onPress={() => {
                if (!device.hasTorch) return;
                setTorch((p) => (p === 'off' ? 'on' : 'off'));
              }}
              disabled={!device.hasTorch}
              style={[
                styles.torchBtn,
                {
                  backgroundColor:
                    torch === 'on' ? withOpacity('#FFFFFF', 0.22) : withOpacity('#FFFFFF', 0.08),
                  borderColor: withOpacity('#FFFFFF', torch === 'on' ? 0.5 : 0.22),
                  opacity: device.hasTorch ? 1 : 0.4,
                },
              ]}
              accessibilityRole="button"
              accessibilityState={{ disabled: !device.hasTorch }}
              accessibilityLabel={t('attendance.toggleTorch')}
            >
              {torch === 'on' ? (
                <Flashlight size={22} color="#FFFFFF" />
              ) : (
                <ZapOff size={22} color={withOpacity('#FFFFFF', 0.85)} />
              )}
            </Pressable>
          </View>
        </LinearGradient>
      }
    />
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  // Mask: frame dışını koyu bir tabakayla karart
  maskRow: { flex: 1, flexDirection: 'row' },
  maskMiddle: { height: FRAME_SIZE, flexDirection: 'row' },
  maskFill: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)' },
  // Frame & köşe L bracket'ları
  frame: { position: 'relative', overflow: 'hidden', borderRadius: 20 },
  corner: {
    position: 'absolute',
    width: 32,
    height: 32,
    borderColor: '#FFFFFF',
  },
  cornerTL: { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4, borderTopLeftRadius: 18 },
  cornerTR: { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4, borderTopRightRadius: 18 },
  cornerBL: { bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4, borderBottomLeftRadius: 18 },
  cornerBR: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 4,
    borderRightWidth: 4,
    borderBottomRightRadius: 18,
  },
  scanLineWrap: {
    position: 'absolute',
    left: 12,
    right: 12,
    height: 4,
    top: 0,
  },
  scanLine: {
    height: 4,
    borderRadius: 2,
  },
  resultOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
  },
  // Bottom controls
  bottomBar: {
    paddingTop: 28,
    paddingBottom: 18,
    paddingHorizontal: 20,
  },
  hintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
    paddingHorizontal: 16,
  },
  controlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  zoomGroup: {
    flexDirection: 'row',
    gap: 8,
    flex: 1,
    justifyContent: 'center',
  },
  zoomPill: {
    minWidth: 44,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  torchBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
