import React, { useCallback, useState } from 'react';
import { View, Text, FlatList, RefreshControl, Pressable } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Bell, CheckCheck, Trash2 } from 'lucide-react-native';
import Toast from 'react-native-toast-message';
import { ListScaffold } from '@components/scaffolds/ListScaffold';
import { GlassCard } from '@components/glass/GlassCard';
import { GlassButton } from '@components/glass/GlassButton';
import { useTheme } from '@theme/ThemeContext';
import { notificationsApi } from '@services/api/notificationsApi';
import type { Notification } from '@services/api/notificationsApi';

function tryParseParams(json?: string | null): Record<string, unknown> {
  if (!json) return {};
  try { return JSON.parse(json) as Record<string, unknown>; } catch { return {}; }
}

export default function NotificationsScreen() {
  const { t } = useTranslation();
  const { colors, fontSize: fs, fontWeight: fw, screenPadding, withOpacity } = useTheme();

  const [items, setItems] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await notificationsApi.list();
      setItems(data);
    } catch {
      // empty
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  React.useEffect(() => { void load(); }, [load]);

  const onRefresh = () => { setRefreshing(true); void load(); };

  const handleMarkAllRead = async () => {
    try {
      await notificationsApi.markAllRead();
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch {
      Toast.show({ type: 'error', text1: t('errors.unknownError') });
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await notificationsApi.deleteOne(id);
      setItems((prev) => prev.filter((n) => n.id !== id));
    } catch {
      // ignore
    }
  };

  const handleMarkRead = async (id: number) => {
    try {
      await notificationsApi.markRead(id);
      setItems((prev) => prev.map((n) => n.id === id ? { ...n, isRead: true } : n));
    } catch {
      // ignore
    }
  };

  const unreadCount = items.filter((n) => !n.isRead).length;

  const hero = unreadCount > 0 ? (
    <GlassButton
      title={t('notifications.markAllRead')}
      onPress={handleMarkAllRead}
      variant="secondary"
      fullWidth
      size="sm"
      icon={<CheckCheck size={16} color={colors.text.primary} />}
    />
  ) : undefined;

  return (
    <ListScaffold title={t('nav.notifications')} showBack hero={hero}>
      <FlatList
        data={items}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={{ paddingHorizontal: screenPadding, paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.input.focusBorder} />}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={{ alignItems: 'center', marginTop: 60 }}>
            <Bell size={48} color={colors.text.tertiary} />
            <Text style={{ color: colors.text.tertiary, marginTop: 12 }}>
              {loading ? t('common.loading') : t('notifications.empty')}
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable onPress={() => !item.isRead && void handleMarkRead(item.id)}>
            <GlassCard style={{ marginBottom: 10, flexDirection: 'row', alignItems: 'flex-start', gap: 10, opacity: item.isRead ? 0.7 : 1 }}>
              <View style={{
                width: 36, height: 36, borderRadius: 18,
                backgroundColor: item.isRead ? colors.glass.backgroundMedium : withOpacity(colors.input.focusBorder, 0.13),
                alignItems: 'center', justifyContent: 'center',
              }}>
                <Bell size={18} color={item.isRead ? colors.text.tertiary : colors.input.focusBorder} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.text.primary, fontWeight: item.isRead ? fw.regular : fw.semibold }} numberOfLines={2}>
                  {item.titleKey ? t(item.titleKey, tryParseParams(item.messageParamsJson)) : item.title}
                </Text>
                <Text style={{ color: colors.text.secondary, fontSize: fs.small, marginTop: 2 }} numberOfLines={3}>
                  {item.messageKey ? t(item.messageKey, tryParseParams(item.messageParamsJson)) : item.message}
                </Text>
                <Text style={{ color: colors.text.tertiary, fontSize: fs.small, marginTop: 4 }}>
                  {new Date(item.createdAt).toLocaleString('tr-TR')}
                </Text>
              </View>
              <Pressable onPress={() => void handleDelete(item.id)} hitSlop={8}>
                <Trash2 size={16} color={colors.status.error.DEFAULT} />
              </Pressable>
            </GlassCard>
          </Pressable>
        )}
      />
    </ListScaffold>
  );
}
