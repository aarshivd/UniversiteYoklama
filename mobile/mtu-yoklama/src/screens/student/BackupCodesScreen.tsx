/**
 * BackupCodesScreen — Yedek kod yönetim ekranı (Google MFA pattern, mobile).
 *
 * Endpoints:
 * - GET /backupcodes/status — kalan kod sayısı
 * - POST /backupcodes/generate — 8 yeni kod (eski'leri silinir)
 *
 * UX:
 * - Status göster (kalan/toplam)
 * - "Yeni kod üret" butonu
 * - Üretildiğinde kodları LİSTELE (1 kez gösterilir, kapatınca bir daha gösterilmez)
 * - Pano kopyalama desteği
 */

import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, Pressable, Alert } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useTranslation } from 'react-i18next';
import { Key, Copy, RefreshCw, AlertTriangle, ShieldCheck } from 'lucide-react-native';
import Toast from 'react-native-toast-message';
import { FormScaffold } from '@components/scaffolds/FormScaffold';
import { GlassCard } from '@components/glass/GlassCard';
import { GlassButton } from '@components/glass/GlassButton';
import { useTheme } from '@theme/ThemeContext';
import { devicesApi, type BackupCodeStatus } from '@services/api/devicesApi';

export default function BackupCodesScreen() {
  const { t } = useTranslation();
  const { colors, fontSize: fs, fontWeight: fw, spacing } = useTheme();

  const [status, setStatus] = useState<BackupCodeStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [generatedCodes, setGeneratedCodes] = useState<string[] | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const s = await devicesApi.getBackupCodeStatus();
        setStatus(s);
      } catch {
        Toast.show({ type: 'error', text1: t('errors.unknownError') });
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleGenerate = () => {
    Alert.alert(
      t('settings.backupCodesTitle'),
      t('settings.backupCodesGenerateConfirm'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('settings.backupCodesGenerate'),
          style: 'destructive',
          onPress: async () => {
            setGenerating(true);
            try {
              const res = await devicesApi.generateBackupCodes();
              setGeneratedCodes(res.codes);
              setStatus({
                activeCount: res.codes.length,
                totalGenerated: res.codes.length,
                hasCodes: true,
              });
              Toast.show({ type: 'success', text1: t('settings.backupCodesCreated') });
            } catch {
              Toast.show({ type: 'error', text1: t('errors.unknownError') });
            } finally {
              setGenerating(false);
            }
          },
        },
      ],
    );
  };

  const handleCopyAll = async () => {
    if (!generatedCodes) return;
    await Clipboard.setStringAsync(generatedCodes.join('\n'));
    Toast.show({ type: 'success', text1: t('settings.backupCodesCopied') });
  };

  const handleCopySingle = async (code: string) => {
    await Clipboard.setStringAsync(code);
    Toast.show({ type: 'success', text1: t('settings.backupCodesCopied') });
  };

  return (
    <FormScaffold title={t('settings.backupCodesTitle')} showBack>
      <ScrollView contentContainerStyle={{ gap: spacing.md }}>
        <Text style={{ fontSize: fs.small, color: colors.text.tertiary, marginHorizontal: 4 }}>
          {t('settings.backupCodesDesc')}
        </Text>

        {/* Status */}
        {loading ? (
          <GlassCard>
            <Text style={{ color: colors.text.tertiary, textAlign: 'center' }}>{t('common.loading')}</Text>
          </GlassCard>
        ) : (
          <GlassCard>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
              <View
                style={{
                  padding: 8,
                  borderRadius: 8,
                  backgroundColor: status?.hasCodes ? colors.status.success.light : colors.status.warning.light,
                }}
              >
                {status?.hasCodes ? (
                  <ShieldCheck size={20} color={colors.status.success.dark} />
                ) : (
                  <AlertTriangle size={20} color={colors.status.warning.dark} />
                )}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.text.primary, fontWeight: fw.semibold }}>
                  {status?.hasCodes
                    ? t('settings.backupCodesActiveCount', { count: status.activeCount })
                    : t('settings.backupCodesNotGenerated')}
                </Text>
                {status?.hasCodes && (
                  <Text style={{ fontSize: fs.small, color: colors.text.tertiary, marginTop: 2 }}>
                    {t('settings.backupCodesGeneratedTotal', { total: status.totalGenerated })}
                  </Text>
                )}
              </View>
            </View>
          </GlassCard>
        )}

        {/* Generated codes — sadece bir kez gösterilir */}
        {generatedCodes && (
          <>
            <GlassCard>
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm }}>
                <AlertTriangle size={18} color={colors.status.warning.dark} />
                <Text style={{ flex: 1, color: colors.status.warning.dark, fontSize: fs.small }}>
                  {t('settings.backupCodesWarning')}
                </Text>
              </View>
            </GlassCard>

            <GlassCard>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {generatedCodes.map((code, idx) => (
                  <Pressable
                    key={idx}
                    onPress={() => void handleCopySingle(code)}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 6,
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      borderRadius: 8,
                      backgroundColor: colors.glass.backgroundIntense,
                      borderWidth: 1,
                      borderColor: colors.input.border,
                    }}
                  >
                    <Key size={12} color={colors.input.focusBorder} />
                    <Text
                      style={{
                        color: colors.text.primary,
                        fontWeight: fw.semibold,
                        fontSize: fs.body,
                        letterSpacing: 1,
                        fontFamily: 'monospace',
                      }}
                    >
                      {code}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <GlassButton
                title={t('settings.backupCodesCopyAll')}
                onPress={handleCopyAll}
                variant="secondary"
                fullWidth
                style={{ marginTop: spacing.md }}
                icon={<Copy size={16} color={colors.text.primary} />}
              />
            </GlassCard>
          </>
        )}

        {/* Generate button */}
        <GlassButton
          title={
            generating
              ? t('common.loading')
              : status?.hasCodes
              ? t('settings.backupCodesRegenerate')
              : t('settings.backupCodesGenerate')
          }
          onPress={handleGenerate}
          disabled={generating}
          fullWidth
          icon={<RefreshCw size={18} color="#FFFFFF" />}
        />
      </ScrollView>
    </FormScaffold>
  );
}
