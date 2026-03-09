'use client';

import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';
import { Clock, CheckCircle, XCircle, FileText, Calendar, ChevronRight } from 'lucide-react';
import { Badge } from '@/components/atoms/Badge';
import type { StudentExcuse, ExcuseStatus } from '../types';

interface ExcuseCardProps {
  excuse: StudentExcuse;
  index: number;
  onClick: () => void;
}

const statusConfig: Record<ExcuseStatus, {
  label: string;
  variant: 'warning' | 'success' | 'error';
  icon: typeof Clock;
  borderClass: string;
  bgClass: string;
  iconBgClass: string;
  iconColor: string;
  codeBadgeClass: string;
}> = {
  Pending: {
    label: 'Beklemede',
    variant: 'warning',
    icon: Clock,
    borderClass: 'border-l-4 border-l-mtu-gold-400',
    bgClass: 'bg-mtu-gold-50/50 dark:bg-mtu-gold-500/5',
    iconBgClass: 'bg-mtu-gold-100 dark:bg-mtu-gold-500/20',
    iconColor: 'text-mtu-gold-600 dark:text-mtu-gold-400',
    codeBadgeClass: 'border-mtu-gold-400 text-mtu-gold-700 dark:text-mtu-gold-400 bg-mtu-gold-50 dark:bg-transparent',
  },
  Approved: {
    label: 'Onaylandı',
    variant: 'success',
    icon: CheckCircle,
    borderClass: 'border-l-4 border-l-mtu-turquoise-500',
    bgClass: 'bg-mtu-turquoise-50/50 dark:bg-mtu-turquoise-500/5',
    iconBgClass: 'bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/20',
    iconColor: 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400',
    codeBadgeClass: 'border-mtu-turquoise-500 text-mtu-turquoise-700 dark:text-mtu-turquoise-400 bg-mtu-turquoise-50 dark:bg-transparent',
  },
  Rejected: {
    label: 'Reddedildi',
    variant: 'error',
    icon: XCircle,
    borderClass: 'border-l-4 border-l-mtu-orange-500',
    bgClass: 'bg-mtu-orange-50/50 dark:bg-mtu-orange-500/5',
    iconBgClass: 'bg-mtu-orange-100 dark:bg-mtu-orange-500/20',
    iconColor: 'text-mtu-orange-600 dark:text-mtu-orange-400',
    codeBadgeClass: 'border-mtu-orange-500 text-mtu-orange-700 dark:text-mtu-orange-400 bg-mtu-orange-50 dark:bg-transparent',
  },
};

export default function ExcuseCard({ excuse, index, onClick }: Readonly<ExcuseCardProps>) {
  const config = statusConfig[excuse.status];
  const StatusIcon = config.icon;

  return (
    <motion.div
      whileHover={{ scale: 1.01 }}
      whileTap={{ scale: 0.99 }}
      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
    >
      <button
        type="button"
        onClick={onClick}
        className={`w-full text-left rounded-xl ${config.borderClass} ${config.bgClass} border border-mtu-navy-100/50 dark:border-white/10 backdrop-blur-sm cursor-pointer hover:shadow-md transition-shadow duration-200`}
      >
        <div className="p-5">
          <div className="flex items-start gap-4">
            {/* Status Icon Circle with Number */}
            <div className="flex flex-col items-center gap-1 shrink-0">
              <div className={`w-10 h-10 rounded-full ${config.iconBgClass} flex items-center justify-center`}>
                <StatusIcon className={`w-5 h-5 ${config.iconColor}`} />
              </div>
              <span className="text-[10px] font-bold text-mtu-gray-400 dark:text-mtu-gray-500">
                #{index}
              </span>
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
              {/* Course Info */}
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                <Badge variant="outline" size="xs" className={config.codeBadgeClass}>
                  {excuse.courseCode}
                </Badge>
                <Badge variant={config.variant} size="xs" className="flex items-center gap-1">
                  <StatusIcon className="w-3 h-3" />
                  {config.label}
                </Badge>
              </div>

              {/* Course Name */}
              <h3 className="text-base font-semibold text-mtu-navy-900 dark:text-white mb-1 truncate">
                {excuse.courseName}
              </h3>

              {/* Date */}
              <div className="flex items-center gap-1 text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
                <Calendar className="w-3.5 h-3.5" />
                {format(new Date(excuse.sessionDate), 'd MMMM yyyy', { locale: tr })}
              </div>

              {/* Reason Preview */}
              <p className="text-sm text-mtu-gray-600 dark:text-mtu-gray-400 mt-2 line-clamp-2">
                {excuse.reason}
              </p>

              {/* Document indicator */}
              {excuse.files && excuse.files.length > 0 && (
                <div className="flex items-center gap-1 mt-2 text-xs text-mtu-turquoise-600 dark:text-mtu-turquoise-400">
                  <FileText className="w-3 h-3" />
                  {excuse.files.length === 1 ? 'Belge ekli' : `${excuse.files.length} belge ekli`}
                </div>
              )}
            </div>

            <ChevronRight className="w-5 h-5 text-mtu-gray-400 shrink-0 mt-1" />
          </div>

          {/* Submission Date */}
          <div className="mt-4 pt-3 border-t border-mtu-gray-200/60 dark:border-white/10 text-xs text-mtu-gray-500 dark:text-mtu-gray-500 pl-14">
            {'Gönderilme: '}{format(new Date(excuse.submittedAt), 'd MMM yyyy HH:mm', { locale: tr })}
          </div>
        </div>
      </button>
    </motion.div>
  );
}
