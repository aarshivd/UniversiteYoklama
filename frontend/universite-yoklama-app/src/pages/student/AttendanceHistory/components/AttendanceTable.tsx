'use client';

import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';
import { CheckCircle, XCircle, Clock, FileText, MapPin } from 'lucide-react';
import { Badge } from '@/components/atoms/Badge';
import { GlassCard } from '@/components/molecules/GlassCard';
import { EmptyState } from '@/components/molecules/EmptyState';
import type { AttendanceHistoryItem, AttendanceStatus } from '../types';

interface AttendanceTableProps {
  records: AttendanceHistoryItem[];
  isLoading?: boolean;
}

const statusConfig: Record<AttendanceStatus, { label: string; variant: 'success' | 'error' | 'warning' | 'info'; icon: typeof CheckCircle }> = {
  Present: { label: 'Kat\u0131ld\u0131', variant: 'success', icon: CheckCircle },
  Absent: { label: 'Kat\u0131lmad\u0131', variant: 'error', icon: XCircle },
  Late: { label: 'Ge\u00e7 Kald\u0131', variant: 'warning', icon: Clock },
  Excused: { label: 'Mazeretli', variant: 'info', icon: FileText },
};

export default function AttendanceTable({ records, isLoading }: AttendanceTableProps) {
  if (records.length === 0) {
    return (
      <EmptyState
        icon={CheckCircle}
        title="Kay\u0131t Bulunamad\u0131"
        description="Se\u00e7ilen kriterlere uygun yoklama kayd\u0131 bulunmuyor."
      />
    );
  }

  // Group records by date
  const groupedRecords = records.reduce((acc, record) => {
    const date = record.sessionDate.split('T')[0];
    if (!acc[date]) acc[date] = [];
    acc[date].push(record);
    return acc;
  }, {} as Record<string, AttendanceHistoryItem[]>);

  const sortedDates = Object.keys(groupedRecords).sort((a, b) =>
    new Date(b).getTime() - new Date(a).getTime()
  );

  return (
    <div className="space-y-6">
      {sortedDates.map((date, dateIndex) => (
        <motion.div
          key={date}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: dateIndex * 0.05 }}
        >
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-mtu-turquoise-500/20 flex items-center justify-center">
              <span className="text-sm font-bold text-mtu-turquoise-400">
                {format(new Date(date), 'dd', { locale: tr })}
              </span>
            </div>
            <div>
              <p className="text-sm font-semibold text-white">
                {format(new Date(date), 'EEEE', { locale: tr })}
              </p>
              <p className="text-xs text-mtu-gray-400">
                {format(new Date(date), 'd MMMM yyyy', { locale: tr })}
              </p>
            </div>
          </div>

          <div className="space-y-2 ml-[52px]">
            {groupedRecords[date].map((record, recordIndex) => {
              const config = statusConfig[record.status];
              const Icon = config.icon;

              return (
                <motion.div
                  key={record.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: dateIndex * 0.05 + recordIndex * 0.02 }}
                >
                  <GlassCard variant="default" padding="sm" className="group">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                          record.status === 'Present' ? 'bg-emerald-500/20' :
                          record.status === 'Absent' ? 'bg-red-500/20' :
                          record.status === 'Late' ? 'bg-amber-500/20' :
                          'bg-blue-500/20'
                        }`}>
                          <Icon className={`w-4 h-4 ${
                            record.status === 'Present' ? 'text-emerald-400' :
                            record.status === 'Absent' ? 'text-red-400' :
                            record.status === 'Late' ? 'text-amber-400' :
                            'text-blue-400'
                          }`} />
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-0.5">
                            <Badge variant="outline" size="xs">
                              {record.courseCode}
                            </Badge>
                            <Badge
                              variant={record.sessionType === 'Theoretical' ? 'soft' : 'info'}
                              size="xs"
                            >
                              {record.sessionType === 'Theoretical' ? 'Teorik' : 'Uygulama'}
                            </Badge>
                          </div>
                          <p className="text-sm text-white truncate">
                            {record.courseName}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        {record.distanceFromClassroom !== null && (
                          <div className="hidden sm:flex items-center gap-1 text-xs text-mtu-gray-400">
                            <MapPin className="w-3 h-3" />
                            <span>{record.distanceFromClassroom.toFixed(0)}m</span>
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
      ))}
    </div>
  );
}
