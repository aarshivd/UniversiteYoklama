import React from 'react';
import {
  View,
  RefreshControl,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { FlashList, type ListRenderItem } from '@shopify/flash-list';
import { Inbox } from 'lucide-react-native';
import { Skeleton } from '@components/ui/Skeleton';
import { EmptyState } from '@components/ui/EmptyState';
import { useTheme } from '@theme/ThemeContext';

interface DataListProps<T> {
  data: T[] | undefined;
  loading?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  renderItem: ListRenderItem<T>;
  keyExtractor: (item: T, index: number) => string;
  emptyTitle?: string;
  emptyMessage?: string;
  emptyIcon?: React.ReactNode;
  ListHeaderComponent?: React.ReactElement | null;
  ListFooterComponent?: React.ReactElement | null;
  contentContainerStyle?: StyleProp<ViewStyle>;
  skeletonCount?: number;
}

export function DataList<T>({
  data,
  loading = false,
  refreshing = false,
  onRefresh,
  renderItem,
  keyExtractor,
  emptyTitle,
  emptyMessage,
  emptyIcon,
  ListHeaderComponent,
  ListFooterComponent,
  contentContainerStyle,
  skeletonCount = 4,
}: DataListProps<T>) {
  const { colors, spacing } = useTheme();

  if (loading && (!data || data.length === 0)) {
    return (
      <View style={{ gap: spacing.sm, paddingHorizontal: spacing.lg }}>
        {ListHeaderComponent}
        {Array.from({ length: skeletonCount }).map((_, i) => (
          <Skeleton key={i} height={84} variant="rect" />
        ))}
      </View>
    );
  }

  return (
    <FlashList
      data={data ?? []}
      renderItem={renderItem}
      keyExtractor={keyExtractor}
      ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
      ListHeaderComponent={ListHeaderComponent ?? undefined}
      ListFooterComponent={ListFooterComponent ?? undefined}
      ListEmptyComponent={
        <EmptyState
          icon={emptyIcon ?? <Inbox size={36} color={colors.text.tertiary} />}
          title={emptyTitle ?? '—'}
          description={emptyMessage ?? ''}
        />
      }
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.input.focusBorder}
          />
        ) : undefined
      }
      contentContainerStyle={contentContainerStyle as object}
      showsVerticalScrollIndicator={false}
    />
  );
}
