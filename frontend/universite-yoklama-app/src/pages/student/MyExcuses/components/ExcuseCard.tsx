'use client';

import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';
import { Clock, CheckCircle, XCircle, FileText, Calendar, ChevronRight } from 'lucide-react';
import { Badge } from '@/components/atoms/Badge';
import { GlassCard } from '@/components/molecules/GlassCard';
import type { StudentExcuse, ExcuseStatus } from '../types';

interface ExcuseCardProps {
  excuse: StudentExcuse;
  onClick: () => void;
}

const statusConfig: Record<ExcuseStatus, { label: string; variant: 'warning' | 'success' | 'error'; icon: typeof Clock }> = {
  Pending: { label: 'Beklemede', variant: 'warning', icon: Clock },
  Approved: { label: 'Onayland\u0131', variant: 'success', icon: CheckCircle },
  Rejected: { label: 'Reddedildi', variant: 'error', icon: XCircle },
};

export default function ExcuseCard({ excuse, onClick }: Readonly<ExcuseCardProps>) {
  const config = statusConfig[excuse.status];
  const Icon = config.icon;

  return (
    <motion.div
      whileHover={{ scale: 1.01 }}
      whileTap={{ scale: 0.99 }}
      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
    >
      <GlassCard
        variant="default"
        padding="none"
        hover="glow"
        className="cursor-pointer"
        onClick={onClick}
      >
        <div className="p-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              {/* Course Info */}
              <div className="flex items-center gap-2 mb-2">
                <Badge variant="outline" size="xs">
                  {excuse.courseCode}
                </Badge>
                <Badge variant={config.variant} size="xs" className="flex items-center gap-1">
                  <Icon className="w-3 h-3" />
                  {config.label}
                </Badge>
              </div>

              {/* Course Name */}
              <h3 className="text-base font-semibold text-white mb-1 truncate">
                {excuse.courseName}
              </h3>

              {/* Date */}
              <div className="flex items-center gap-1 text-sm text-mtu-gray-400">
                <Calendar className="w-3.5 h-3.5" />
                {format(new Date(excuse.sessionDate), 'd MMMM yyyy', { locale: tr })}
              </div>

              {/* Reason Preview */}
              <p className="text-sm text-mtu-gray-400 mt-2 line-clamp-2">
                {excuse.reason}
              </p>

              {/* Document indicator */}
              {excuse.documentPath && (
                <div className="flex items-center gap-1 mt-2 text-xs text-mtu-turquoise-400">
                  <FileText className="w-3 h-3" />
                  Belge ekli
                </div>
              )}
            </div>

            <ChevronRight className="w-5 h-5 text-mtu-gray-400 shrink-0" />
          </div>

          {/* Submission Date */}
          <div className="mt-4 pt-3 border-t border-white/10 text-xs text-mtu-gray-500">
            G\u00f6nderilme: {format(new Date(excuse.submittedAt), 'd MMM yyyy HH:mm', { locale: tr })}
          </div>
        </div>
      </GlassCard>
    </motion.div>
  );
}
