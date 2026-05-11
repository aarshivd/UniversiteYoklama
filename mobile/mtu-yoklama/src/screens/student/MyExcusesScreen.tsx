import React, { useCallback, useState } from 'react';
import { View, Text, FlatList, RefreshControl } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { Clock, CheckCircle2, XCircle, Plus } from 'lucide-react-native';
import { ListScaffold } from '@components/scaffolds/ListScaffold';
import { GlassCard } from '@components/glass/GlassCard';
import { GlassButton } from '@components/glass/GlassButton';
import { GlassFAB } from '@components/glass/GlassFAB';
import { useTheme } from '@theme/ThemeContext';
import { excusesApi } from '@services/api/excusesApi';
import type { Excuse } from '@services/api/excusesApi';

type StudentStackList = {
  MyExcuses: undefined;
  SubmitExcuse: undefined;
};
type Nav = NativeStackNavigationProp<StudentStackList, 'MyExcuses'>;

function statusConfig(status: string, colors: ReturnType<typeof useTheme>['colors']) {
  switch (status) {
    case 'Approved': return { icon: <CheckCircle2 size={20} color={colors.status.success.DEFAULT} />, bg: colors.status.success.light, text: colors.status.success.dark };
    case 'Rejected': return { icon: <XCircle size={20} color={colors.status.error.DEFAULT} />, bg: colors.status.error.light, text: colors.status.error.dark };
    default: return { icon: <Clock size={20} color={colors.status.warning.DEFAULT} />, bg: colors.status.warning.light, text: colors.status.warning.dark };
  }
}

export default function MyExcusesScreen() {
  const navigation = useNavigation<Nav>();
  const { t } = useTranslation();
  const { colors, fontSize: fs, fontWeight: fw, screenPadding } = useTheme();

  const [excuses, setExcuses] = useState<Excuse[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await excusesApi.getMyExcuses();
      setExcuses(data);
    } catch {
      // empty state
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  React.useEffect(() => { void load(); }, [load]);

  const onRefresh = () => { setRefreshing(true); void load(); };

  return (
    <ListScaffold
      title={t('nav.excuses')}
      fab={
        <GlassFAB
          icon={<Plus size={24} color="#FFFFFF" />}
          onPress={() => navigation.navigate('SubmitExcuse')}
          accessibilityLabel={t('excuse.submitExcuse')}
        />
      }
    >
      <FlatList
        data={excuses}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={{ paddingHorizontal: screenPadding, paddingVertical: 12, paddingBottom: 100 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.input.focusBorder} />}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={{ alignItems: 'center', marginTop: 60 }}>
            <Text style={{ color: colors.text.tertiary }}>
              {loading ? t('common.loading') : t('excuse.noExcuses')}
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const cfg = statusConfig(item.status, colors);
          return (
            <GlassCard style={{ marginBottom: 10, flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
              {cfg.icon}
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.text.primary, fontWeight: fw.semibold }} numberOfLines={1}>
                  {item.courseCode} — {item.courseName}
                </Text>
                <Text style={{ color: colors.text.tertiary, fontSize: fs.small, marginTop: 2 }}>
                  {new Date(item.sessionDate).toLocaleDateString('tr-TR')} · {item.sessionType}
                </Text>
                <Text style={{ color: colors.text.secondary, fontSize: fs.small, marginTop: 4 }} numberOfLines={2}>
                  {item.reason}
                </Text>
                {item.adminResponse && (
                  <Text style={{ color: colors.text.tertiary, fontSize: fs.small, marginTop: 4, fontStyle: 'italic' }}>
                    {item.adminResponse}
                  </Text>
                )}
              </View>
              <View style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, backgroundColor: cfg.bg }}>
                <Text style={{ fontSize: fs.small, color: cfg.text, fontWeight: fw.semibold }}>
                  {t(`excuse.${item.status.toLowerCase()}`) || item.status}
                </Text>
              </View>
            </GlassCard>
          );
        }}
      />
    </ListScaffold>
  );
}
