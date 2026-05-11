import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, ScrollView, Pressable } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import * as DocumentPicker from 'expo-document-picker';
import { FileText, Upload, X, CheckCircle2 } from 'lucide-react-native';
import Toast from 'react-native-toast-message';
import { FormScaffold } from '@components/scaffolds/FormScaffold';
import { GlassCard } from '@components/glass/GlassCard';
import { GlassInput } from '@components/glass/GlassInput';
import { GlassButton } from '@components/glass/GlassButton';
import { useTheme } from '@theme/ThemeContext';
import { excusesApi } from '@services/api/excusesApi';
import { fileUploadApi } from '@services/api/fileUploadApi';
import type { ExcusableAttendance } from '@services/api/excusesApi';
import { handleApiError } from '@utils/errorHandler';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
const MAX_SIZE = 10 * 1024 * 1024;

export default function SubmitExcuseScreen() {
  const navigation = useNavigation();
  const { t } = useTranslation();
  const { colors, fontSize: fs, fontWeight: fw, spacing } = useTheme();

  const [sessions, setSessions] = useState<ExcusableAttendance[]>([]);
  const [selected, setSelected] = useState<ExcusableAttendance | null>(null);
  const [reason, setReason] = useState('');
  const [file, setFile] = useState<{ uri: string; name: string; type: string } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const loadSessions = useCallback(async () => {
    try {
      const data = await excusesApi.getExcusableSessions();
      setSessions(data.filter((s) => s.canSubmitExcuse));
    } catch {
      // empty
    }
  }, []);

  useEffect(() => { void loadSessions(); }, [loadSessions]);

  const handlePickFile = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({ type: ALLOWED_TYPES, copyToCacheDirectory: true });
      if (res.canceled || !res.assets?.[0]) return;
      const asset = res.assets[0];
      if (asset.size && asset.size > MAX_SIZE) {
        Toast.show({ type: 'error', text1: t('auth.fileSizeError') });
        return;
      }
      setFile({ uri: asset.uri, name: asset.name, type: asset.mimeType ?? 'application/octet-stream' });
    } catch (err) {
      handleApiError(err);
    }
  };

  const handleSubmit = async () => {
    const next: Record<string, string> = {};
    if (!selected) next.session = t('excuse.selectSessionError');
    if (reason.trim().length < 10) next.reason = t('auth.reasonMinLength');
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSubmitting(true);
    try {
      let fileIds: number[] | undefined;
      if (file) {
        const uploaded = await fileUploadApi.uploadExcuseFile(file);
        fileIds = [uploaded.id];
      }
      await excusesApi.create({ attendanceRecordId: selected!.attendanceRecordId, reason: reason.trim(), fileIds });
      setDone(true);
      Toast.show({ type: 'success', text1: t('excuse.submitSuccess') });
    } catch (err) {
      handleApiError(err);
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <FormScaffold title={t('excuse.submitExcuse')}>
        <View style={{ alignItems: 'center', paddingVertical: spacing['2xl'] }}>
          <CheckCircle2 size={56} color={colors.status.success.DEFAULT} />
          <Text style={{ fontSize: fs.h3, fontWeight: fw.semibold, color: colors.text.primary, marginTop: spacing.sm }}>
            {t('excuse.submitSuccess')}
          </Text>
          <GlassButton
            title={t('common.back')}
            onPress={() => navigation.goBack()}
            fullWidth
            style={{ marginTop: spacing.lg }}
          />
        </View>
      </FormScaffold>
    );
  }

  return (
    <FormScaffold title={t('excuse.submitExcuse')}>
      <GlassCard>
        <Text style={{ fontSize: fs.small, color: colors.text.tertiary, marginBottom: 6 }}>
          {t('excuse.selectSession')}
        </Text>
        <ScrollView style={{ maxHeight: 200 }} nestedScrollEnabled showsVerticalScrollIndicator={false}>
          {sessions.length === 0 && (
            <Text style={{ color: colors.text.tertiary, fontSize: fs.small, textAlign: 'center', paddingVertical: 12 }}>
              {t('excuse.noExcusableSessions')}
            </Text>
          )}
          {sessions.map((s) => {
            const isSelected = selected?.attendanceRecordId === s.attendanceRecordId;
            return (
              <Pressable
                key={s.attendanceRecordId}
                onPress={() => setSelected(s)}
                style={{
                  padding: 12, borderRadius: 10, marginBottom: 6,
                  borderWidth: 1,
                  borderColor: isSelected ? colors.input.focusBorder : colors.input.border,
                  backgroundColor: isSelected ? colors.glass.backgroundMedium : 'transparent',
                }}
              >
                <Text style={{ color: colors.text.primary, fontWeight: fw.medium }} numberOfLines={1}>
                  {s.courseCode} — {s.courseName}
                </Text>
                <Text style={{ color: colors.text.tertiary, fontSize: fs.small, marginTop: 2 }}>
                  {new Date(s.sessionDate).toLocaleDateString('tr-TR')} · {s.sessionType}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
        {errors.session && <Text style={{ color: colors.status.error.DEFAULT, fontSize: fs.small, marginBottom: spacing.xs }}>{errors.session}</Text>}
      </GlassCard>

      <GlassInput
        label={t('auth.changeReason')}
        placeholder={t('auth.changeReasonPlaceholder')}
        value={reason}
        onChangeText={setReason}
        error={errors.reason}
        multiline
        maxLength={1000}
      />

      <View>
        <Text style={{ fontSize: fs.small, color: colors.text.tertiary, marginBottom: 6 }}>
          {t('auth.uploadDocument')}
        </Text>
        {file ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.input.border, gap: 8 }}>
            <FileText size={20} color={colors.input.focusBorder} />
            <Text style={{ flex: 1, color: colors.text.primary }} numberOfLines={1}>{file.name}</Text>
            <Pressable onPress={() => setFile(null)} hitSlop={8}>
              <X size={18} color={colors.status.error.DEFAULT} />
            </Pressable>
          </View>
        ) : (
          <Pressable
            onPress={handlePickFile}
            style={{ alignItems: 'center', padding: spacing.md, borderRadius: 12, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.input.border }}
          >
            <Upload size={24} color={colors.text.tertiary} />
            <Text style={{ color: colors.text.tertiary, marginTop: 6, fontSize: fs.small }}>{t('auth.clickToSelectFile')}</Text>
          </Pressable>
        )}
      </View>

      <GlassButton
        title={submitting ? t('auth.sending') : t('excuse.submitExcuse')}
        onPress={handleSubmit}
        loading={submitting}
        disabled={submitting}
        fullWidth
        size="lg"
      />
    </FormScaffold>
  );
}
