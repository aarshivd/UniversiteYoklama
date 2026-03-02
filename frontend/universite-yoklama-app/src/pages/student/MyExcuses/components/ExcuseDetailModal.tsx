'use client';

import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';
import {
  X,
  Clock,
  CheckCircle,
  XCircle,
  FileText,
  Calendar,
  User,
  MessageSquare,
  ExternalLink,
} from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import type { StudentExcuse, ExcuseStatus } from '../types';

interface ExcuseDetailModalProps {
  excuse: StudentExcuse | null;
  onClose: () => void;
}

const statusConfig: Record<ExcuseStatus, {
  label: string;
  variant: 'warning' | 'success' | 'error';
  icon: typeof Clock;
  bgClass: string;
  lightBgClass: string;
  iconColor: string;
  borderClass: string;
  headerGradient: string;
}> = {
  Pending: {
    label: 'Beklemede',
    variant: 'warning',
    icon: Clock,
    bgClass: 'bg-mtu-gold-100 dark:bg-mtu-gold-500/20',
    lightBgClass: 'bg-mtu-gold-50 dark:bg-mtu-gold-500/10',
    iconColor: 'text-mtu-gold-600 dark:text-mtu-gold-400',
    borderClass: 'border-mtu-gold-300 dark:border-mtu-gold-500/30',
    headerGradient: 'bg-gradient-to-r from-mtu-gold-50 via-mtu-gold-100/50 to-mtu-gold-50 dark:from-mtu-gold-500/10 dark:via-mtu-gold-500/5 dark:to-transparent',
  },
  Approved: {
    label: 'Onaylandı',
    variant: 'success',
    icon: CheckCircle,
    bgClass: 'bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/20',
    lightBgClass: 'bg-mtu-turquoise-50 dark:bg-mtu-turquoise-500/10',
    iconColor: 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400',
    borderClass: 'border-mtu-turquoise-300 dark:border-mtu-turquoise-500/30',
    headerGradient: 'bg-gradient-to-r from-mtu-turquoise-50 via-mtu-turquoise-100/50 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/10 dark:via-mtu-turquoise-500/5 dark:to-transparent',
  },
  Rejected: {
    label: 'Reddedildi',
    variant: 'error',
    icon: XCircle,
    bgClass: 'bg-mtu-orange-100 dark:bg-mtu-orange-500/20',
    lightBgClass: 'bg-mtu-orange-50 dark:bg-mtu-orange-500/10',
    iconColor: 'text-mtu-orange-600 dark:text-mtu-orange-400',
    borderClass: 'border-mtu-orange-300 dark:border-mtu-orange-500/30',
    headerGradient: 'bg-gradient-to-r from-mtu-orange-50 via-mtu-orange-100/50 to-mtu-orange-50 dark:from-mtu-orange-500/10 dark:via-mtu-orange-500/5 dark:to-transparent',
  },
};

export default function ExcuseDetailModal({ excuse, onClose }: Readonly<ExcuseDetailModalProps>) {
  // ESC tuşu ile kapatma
  useEffect(() => {
    if (!excuse) return;

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [excuse, onClose]);

  if (!excuse) return null;

  const config = statusConfig[excuse.status];
  const StatusIcon = config.icon;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby="excuse-detail-title"
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-lg max-h-[90vh] overflow-y-auto"
        >
          <div className="relative bg-white dark:bg-mtu-navy-900 border border-mtu-navy-100/50 dark:border-white/10 rounded-2xl shadow-xl backdrop-blur-xl">
            {/* Header */}
            <div className={`sticky top-0 z-10 p-6 pb-4 border-b border-mtu-navy-100/50 dark:border-white/10 rounded-t-2xl ${config.headerGradient}`}>
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2">
                    <Badge variant="outline" size="sm">
                      {excuse.courseCode}
                    </Badge>
                    <Badge variant={config.variant} size="sm" className="flex items-center gap-1">
                      <StatusIcon className="w-3 h-3" />
                      {config.label}
                    </Badge>
                  </div>
                  <h2 id="excuse-detail-title" className="text-xl font-bold text-mtu-navy-900 dark:text-white truncate">
                    {excuse.courseName}
                  </h2>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onClose}
                  aria-label="Modalı kapat"
                  className="text-mtu-gray-500 dark:text-mtu-gray-400 hover:text-mtu-navy-900 dark:hover:text-white shrink-0"
                >
                  <X className="w-5 h-5" />
                </Button>
              </div>
            </div>

            {/* Content */}
            <div className="p-6 space-y-6">
              {/* Status Banner */}
              <div className={`p-4 rounded-xl ${config.lightBgClass} border ${config.borderClass}`}>
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-full ${config.bgClass} flex items-center justify-center`}>
                    <StatusIcon className={`w-5 h-5 ${config.iconColor}`} />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-mtu-navy-900 dark:text-white">
                      {excuse.status === 'Pending' && 'İnceleme bekleniyor'}
                      {excuse.status === 'Approved' && 'Mazeret onaylandı'}
                      {excuse.status === 'Rejected' && 'Mazeret reddedildi'}
                    </p>
                    <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
                      {excuse.reviewedAt
                        ? `${format(new Date(excuse.reviewedAt), 'd MMMM yyyy HH:mm', { locale: tr })}`
                        : 'Henüz incelenmedi'
                      }
                    </p>
                  </div>
                </div>
              </div>

              {/* Session Date */}
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl ${config.bgClass} flex items-center justify-center`}>
                  <Calendar className={`w-5 h-5 ${config.iconColor}`} />
                </div>
                <div>
                  <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{'Oturum Tarihi'}</p>
                  <p className="text-sm font-medium text-mtu-navy-900 dark:text-white">
                    {format(new Date(excuse.sessionDate), 'd MMMM yyyy, EEEE', { locale: tr })}
                  </p>
                </div>
              </div>

              {/* Reason */}
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <MessageSquare className="w-4 h-4 text-mtu-gray-500 dark:text-mtu-gray-400" />
                  <span className="text-sm font-medium text-mtu-gray-500 dark:text-mtu-gray-400">{'Mazeret Açıklaması'}</span>
                </div>
                <div className="p-4 rounded-xl bg-mtu-navy-50/60 dark:bg-white/5 border border-mtu-navy-100/50 dark:border-white/10">
                  <p className="text-sm text-mtu-navy-900 dark:text-white whitespace-pre-wrap">{excuse.reason}</p>
                </div>
              </div>

              {/* Document */}
              {excuse.documentPath && (
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <FileText className="w-4 h-4 text-mtu-gray-500 dark:text-mtu-gray-400" />
                    <span className="text-sm font-medium text-mtu-gray-500 dark:text-mtu-gray-400">{'Ekli Belge'}</span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full border-mtu-turquoise-300 dark:border-mtu-turquoise-500/30 text-mtu-turquoise-600 dark:text-mtu-turquoise-400"
                    onClick={() => window.open(excuse.documentPath!, '_blank')}
                  >
                    <FileText className="w-4 h-4 mr-2" />
                    {'Belgeyi Görüntüle'}
                    <ExternalLink className="w-3 h-3 ml-2" />
                  </Button>
                </div>
              )}

              {/* Rejection Reason */}
              {excuse.status === 'Rejected' && excuse.rejectionReason && (
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <XCircle className="w-4 h-4 text-mtu-orange-600 dark:text-mtu-orange-400" />
                    <span className="text-sm font-medium text-mtu-orange-600 dark:text-mtu-orange-400">{'Red Gerekçesi'}</span>
                  </div>
                  <div className="p-4 rounded-xl bg-mtu-orange-50 dark:bg-mtu-orange-500/10 border border-mtu-orange-300 dark:border-mtu-orange-500/30">
                    <p className="text-sm text-mtu-orange-700 dark:text-mtu-orange-300">{excuse.rejectionReason}</p>
                  </div>
                </div>
              )}

              {/* Reviewer */}
              {excuse.reviewedBy && (
                <div className="flex items-center gap-3 pt-4 border-t border-mtu-navy-100/50 dark:border-white/10">
                  <User className="w-4 h-4 text-mtu-gray-500 dark:text-mtu-gray-400" />
                  <span className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
                    {'İnceleyen: '}<span className="text-mtu-navy-900 dark:text-white">{excuse.reviewedBy}</span>
                  </span>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
