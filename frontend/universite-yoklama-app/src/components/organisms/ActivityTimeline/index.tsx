'use client';


import { useMemo } from 'react';
import type { ReactNode, ComponentType } from 'react';
import { motion } from 'framer-motion';
import { Circle, CheckCircle, AlertCircle, XCircle, Clock, Info } from 'lucide-react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/utils/cn';
import { Avatar } from '@/components/atoms/Avatar';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';

// Types
export type TimelineItemStatus = 'success' | 'warning' | 'error' | 'info' | 'pending' | 'default';

export interface TimelineItem {
  id: string;
  title: string;
  description?: string;
  timestamp: Date | string;
  icon?: ComponentType<{ className?: string }>;
  status?: TimelineItemStatus;
  user?: {
    name: string;
    avatar?: string;
  };
  metadata?: Record<string, string | ReactNode>;
  badge?: {
    label: string;
    variant?: 'default' | 'primary' | 'success' | 'warning' | 'error';
  };
}

export interface ActivityTimelineProps extends VariantProps<typeof timelineVariants> {
  items: TimelineItem[];
  showConnector?: boolean;
  animated?: boolean;
  groupByDate?: boolean;
  maxItems?: number;
  onLoadMore?: () => void;
  isLoading?: boolean;
  hasMore?: boolean;
  emptyMessage?: string;
  className?: string;
}

const timelineVariants = cva('relative', {
  variants: {
    variant: {
      default: 'space-y-6',
      compact: 'space-y-3',
      detailed: 'space-y-8',
    },
    connectorStyle: {
      solid: '',
      dashed: '',
      dotted: '',
    },
  },
  defaultVariants: {
    variant: 'default',
    connectorStyle: 'solid',
  },
});

const statusConfig: Record<TimelineItemStatus, {
  icon: ComponentType<{ className?: string }>;
  color: string;
  bgColor: string;
  borderColor: string;
}> = {
  success: {
    icon: CheckCircle,
    color: 'text-emerald-500',
    bgColor: 'bg-emerald-100 dark:bg-emerald-900/30',
    borderColor: 'border-emerald-500',
  },
  warning: {
    icon: AlertCircle,
    color: 'text-amber-500',
    bgColor: 'bg-amber-100 dark:bg-amber-900/30',
    borderColor: 'border-amber-500',
  },
  error: {
    icon: XCircle,
    color: 'text-red-500',
    bgColor: 'bg-red-100 dark:bg-red-900/30',
    borderColor: 'border-red-500',
  },
  info: {
    icon: Info,
    color: 'text-mtu-turquoise-500',
    bgColor: 'bg-mtu-turquoise-100 dark:bg-mtu-turquoise-900/30',
    borderColor: 'border-mtu-turquoise-500',
  },
  pending: {
    icon: Clock,
    color: 'text-mtu-gray-400',
    bgColor: 'bg-mtu-gray-100 dark:bg-mtu-navy-800',
    borderColor: 'border-mtu-gray-400',
  },
  default: {
    icon: Circle,
    color: 'text-mtu-navy-400 dark:text-mtu-gray-500',
    bgColor: 'bg-mtu-gray-100 dark:bg-mtu-navy-800',
    borderColor: 'border-mtu-navy-400 dark:border-mtu-gray-500',
  },
};

const connectorClasses = {
  solid: 'border-l-2 border-solid',
  dashed: 'border-l-2 border-dashed',
  dotted: 'border-l-2 border-dotted',
};

// Helper function to format date
function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function formatTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleTimeString('tr-TR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatRelativeTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return 'Az önce';
  if (minutes < 60) return `${minutes} dk önce`;
  if (hours < 24) return `${hours} saat önce`;
  if (days < 7) return `${days} gün önce`;
  return formatDate(d);
}

// Single Timeline Item Component
interface TimelineItemComponentProps {
  item: TimelineItem;
  variant: 'default' | 'compact' | 'detailed' | null | undefined;
  connectorStyle: 'solid' | 'dashed' | 'dotted' | null | undefined;
  showConnector: boolean;
  isLast: boolean;
  index: number;
  animated: boolean;
}

function TimelineItemComponent({
  item,
  variant,
  connectorStyle,
  showConnector,
  isLast,
  index,
  animated,
}: Readonly<TimelineItemComponentProps>) {
  const status = item.status ?? 'default';
  const config = statusConfig[status];
  const IconComponent = item.icon ?? config.icon;

  const content = (
    <div className="relative flex gap-4">
      {/* Connector Line */}
      {showConnector && !isLast && (
        <div
          className={cn(
            'absolute left-5 top-10 bottom-0 -ml-px',
            connectorClasses[connectorStyle ?? 'solid'],
            'border-mtu-gray-200 dark:border-mtu-navy-700'
          )}
          aria-hidden="true"
        />
      )}

      {/* Icon */}
      <div
        className={cn(
          'relative z-10 flex items-center justify-center shrink-0',
          'w-10 h-10 rounded-full',
          config.bgColor,
          'ring-4 ring-white dark:ring-mtu-navy-900'
        )}
      >
        <IconComponent className={cn('w-5 h-5', config.color)} />
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0 pb-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            {/* Title & Badge */}
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-semibold text-mtu-navy-900 dark:text-white">
                {item.title}
              </h3>
              {item.badge && (
                <Badge
                  variant={item.badge.variant ?? 'default'}
                  size="xs"
                >
                  {item.badge.label}
                </Badge>
              )}
            </div>

            {/* Description */}
            {item.description && variant !== 'compact' && (
              <p className="mt-1 text-sm text-mtu-gray-600 dark:text-mtu-gray-400">
                {item.description}
              </p>
            )}

            {/* User */}
            {item.user && variant === 'detailed' && (
              <div className="flex items-center gap-2 mt-2">
                <Avatar
                  src={item.user.avatar}
                  name={item.user.name}
                  size="xs"
                />
                <span className="text-sm text-mtu-gray-600 dark:text-mtu-gray-400">
                  {item.user.name}
                </span>
              </div>
            )}

            {/* Metadata */}
            {item.metadata && variant === 'detailed' && (
              <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2">
                {Object.entries(item.metadata).map(([key, value]) => (
                  <div key={key} className="text-xs text-mtu-gray-500 dark:text-mtu-gray-500">
                    <span className="font-medium">{key}:</span> {value}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Timestamp */}
          <div className="shrink-0 text-right">
            <div className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
              {formatRelativeTime(item.timestamp)}
            </div>
            {variant === 'detailed' && (
              <div className="text-xs text-mtu-gray-400 dark:text-mtu-gray-500 mt-0.5">
                {formatTime(item.timestamp)}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  if (animated) {
    return (
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.3, delay: index * 0.1 }}
      >
        {content}
      </motion.div>
    );
  }

  return content;
}

// Date Group Header
function DateGroupHeader({ date }: Readonly<{ date: string }>) {
  return (
    <div className="sticky top-0 z-10 py-2 mb-4">
      <div className="flex items-center gap-4">
        <div className="h-px flex-1 bg-mtu-gray-200 dark:bg-mtu-navy-700" />
        <span className="text-sm font-medium text-mtu-gray-500 dark:text-mtu-gray-400 px-2">
          {date}
        </span>
        <div className="h-px flex-1 bg-mtu-gray-200 dark:bg-mtu-navy-700" />
      </div>
    </div>
  );
}

// Main ActivityTimeline Component
export function ActivityTimeline({
  items,
  variant = 'default',
  connectorStyle = 'solid',
  showConnector = true,
  animated = true,
  groupByDate = false,
  maxItems,
  onLoadMore,
  isLoading = false,
  hasMore = false,
  emptyMessage = 'Henüz aktivite yok.',
  className,
}: Readonly<ActivityTimelineProps>) {
  // Group items by date if needed
  const groupedItems = useMemo(() => {
  
    if (!groupByDate) return null;

    const groups: Record<string, TimelineItem[]> = {};
    items.forEach((item) => {
  
      const dateKey = formatDate(item.timestamp);
      if (!groups[dateKey]) {
        groups[dateKey] = [];
      }
      groups[dateKey].push(item);
    });

    return groups;
  }, [items, groupByDate]);

  // Apply max items limit
  const displayItems = maxItems ? items.slice(0, maxItems) : items;

  // Empty state
  if (items.length === 0 && !isLoading) {
    return (
      <div className={cn('text-center py-12', className)}>
        <Clock className="w-12 h-12 mx-auto text-mtu-gray-300 dark:text-mtu-navy-600 mb-4" />
        <p className="text-mtu-gray-500 dark:text-mtu-gray-400">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className={cn(timelineVariants({ variant, connectorStyle }), className)}>
      {groupByDate && groupedItems ? (
        // Grouped view
        Object.entries(groupedItems).map(([date, dateItems]) => (
          <div key={date}>
            <DateGroupHeader date={date} />
            {dateItems.map((item, index) => (
              <TimelineItemComponent
                key={item.id}
                item={item}
                variant={variant}
                connectorStyle={connectorStyle}
                showConnector={showConnector}
                isLast={index === dateItems.length - 1}
                index={index}
                animated={animated}
              />
            ))}
          </div>
        ))
      ) : (
        // Flat view
        displayItems.map((item, index) => (
          <TimelineItemComponent
            key={item.id}
            item={item}
            variant={variant}
            connectorStyle={connectorStyle}
            showConnector={showConnector}
            isLast={index === displayItems.length - 1}
            index={index}
            animated={animated}
          />
        ))
      )}

      {/* Load more */}
      {(hasMore || (maxItems && items.length > maxItems)) && onLoadMore && (
        <div className="flex justify-center pt-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={onLoadMore}
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <Spinner size="sm" className="mr-2" />
                Yükleniyor...
              </>
            ) : (
              'Daha fazla göster'
            )}
          </Button>
        </div>
      )}

      {/* Loading state */}
      {isLoading && items.length === 0 && (
        <div className="flex justify-center py-8">
          <Spinner size="lg" />
        </div>
      )}
    </div>
  );
}

export { timelineVariants };
