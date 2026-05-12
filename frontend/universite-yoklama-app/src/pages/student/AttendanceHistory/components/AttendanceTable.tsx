'use client';


import { motion } from 'framer-motion';
import { CheckCircle, XCircle, FileText, MapPin, BookOpen, Beaker, Network } from 'lucide-react';
import { Badge } from '@/components/atoms/Badge';
import { GlassCard } from '@/components/molecules/GlassCard';
import { EmptyState } from '@/components/molecules/EmptyState';
import { formatDateLong, formatWeekday } from '@/utils/formatters';
import { useTranslation } from '@/hooks/useTranslation';
import type { MappedAttendanceRecord, AttendanceStatus } from '../types';

interface AttendanceTableProps {
  records: MappedAttendanceRecord[];
  isLoading?: boolean;
}

export default function AttendanceTable({ records }: Readonly<AttendanceTableProps>) {
  const { t } = useTranslation();

  const statusConfig: Record<AttendanceStatus, {
    label: string;
    variant: 'success' | 'error' | 'warning' | 'info';
    icon: typeof CheckCircle;
    bgClass: string;
    iconClass: string;
    borderClass: string;
  }> = {
    Present: {
      label: t('attendance.present'),
      variant: 'success',
      icon: CheckCircle,
      bgClass: 'bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/20',
      iconClass: 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400',
      borderClass: 'border-l-mtu-turquoise-400',
    },
    Absent: {
      label: t('attendance.absent'),
      variant: 'error',
      icon: XCircle,
      bgClass: 'bg-mtu-orange-100 dark:bg-mtu-orange-500/20',
      iconClass: 'text-mtu-orange-600 dark:text-mtu-orange-400',
      borderClass: 'border-l-mtu-orange-400',
    },
    Excused: {
      label: t('attendance.excused'),
      variant: 'info',
      icon: FileText,
      bgClass: 'bg-mtu-navy-100 dark:bg-mtu-navy-500/20',
      iconClass: 'text-mtu-navy-600 dark:text-mtu-navy-300',
      borderClass: 'border-l-mtu-navy-400',
    },
  };

  if (records.length === 0) {
    return (
      <EmptyState
        icon={CheckCircle}
        title={t('attendance.notFoundTitle')}
        description={t('attendance.notFoundDesc')}
      />
    );
  }

  const groupedRecords = records.reduce<Record<string, MappedAttendanceRecord[]>>((acc, record) => {

    const dateKey = record.sessionDate.split('T')[0] || record.sessionDate;
    acc[dateKey] ??= [];
    acc[dateKey].push(record);
    return acc;
  }, {});

  const sortedDates = Object.keys(groupedRecords).sort((a, b) =>
    new Date(b).getTime() - new Date(a).getTime()
  );

  return (
    <div className="space-y-6">
      {sortedDates.map((date, dateIndex) => {

        const dateRecords = groupedRecords[date];
        if (!dateRecords) return null;

        return (
          <motion.div
            key={date}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: dateIndex * 0.05 }}
          >
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/20 flex items-center justify-center">
                <span className="text-sm font-bold text-mtu-turquoise-600 dark:text-mtu-turquoise-400">
                  {new Date(date).getDate()}
                </span>
              </div>
              <div>
                <p className="text-sm font-semibold text-mtu-navy-900 dark:text-white">
                  {formatWeekday(date)}
                </p>
                <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
                  {formatDateLong(date)}
                </p>
              </div>
            </div>

            <div className="space-y-2 ml-[52px]">
              {dateRecords.map((record, recordIndex) => {

              const config = statusConfig[record.status];
              const Icon = config.icon;
              const isTheoretical = record.sessionType === 'Theoretical';
              const TypeIcon = isTheoretical ? BookOpen : Beaker;

              return (
                <motion.div
                  key={record.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: dateIndex * 0.05 + recordIndex * 0.02 }}
                >
                  <GlassCard variant="default" padding="sm" className={`group border-l-3 ${config.borderClass}`}>
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${config.bgClass}`}>
                          <Icon className={`w-4 h-4 ${config.iconClass}`} />
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-0.5">
                            <Badge variant="outline" size="xs" className="border-mtu-turquoise-400 text-mtu-turquoise-700 dark:text-mtu-turquoise-400">
                              {record.courseCode}
                            </Badge>
                            <Badge
                              variant="outline"
                              size="xs"
                              className={`flex items-center gap-1 ${
                                isTheoretical
                                  ? 'border-mtu-turquoise-400 text-mtu-turquoise-700 dark:text-mtu-turquoise-400 bg-mtu-turquoise-50 dark:bg-mtu-turquoise-500/10'
                                  : 'border-mtu-orange-400 text-mtu-orange-700 dark:text-mtu-orange-400 bg-mtu-orange-50 dark:bg-mtu-orange-500/10'
                              }`}
                            >
                              <TypeIcon className="w-3 h-3" />
                              {isTheoretical ? t('attendance.theoretical') : t('attendance.practical')}
                            </Badge>
                          </div>
                          <p className="text-sm text-mtu-navy-900 dark:text-white truncate">
                            {record.courseName}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        {record.distanceFromClassroom != null && (
                          <div className="hidden sm:flex items-center gap-1 text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
                            <MapPin className="w-3 h-3" />
                            <span>{record.distanceFromClassroom.toFixed(0)}m</span>
                          </div>
                        )}
                        {record.ipAddress && (
                          <div
                            className="hidden md:flex items-center gap-1 text-xs text-mtu-gray-500 dark:text-mtu-gray-400 font-mono"
                            title={record.userAgent ?? undefined}
                          >
                            <Network className="w-3 h-3" />
                            <span>{record.ipAddress}</span>
                          </div>
                        )}
                        <Badge variant={config.variant} size="sm">
                          {config.label}
                        </Badge>
                      </div>
                    </div>
                  </GlassCard>
                </motion.div>
              );
            })}
          </div>
        </motion.div>
        );
      })}
    </div>
  );
}

