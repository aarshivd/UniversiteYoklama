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
import { GlassCard } from '@/components/molecules/GlassCard';
import type { StudentExcuse, ExcuseStatus } from '../types';

interface ExcuseDetailModalProps {
  excuse: StudentExcuse | null;
  onClose: () => void;
}

const statusConfig: Record<ExcuseStatus, { label: string; variant: 'warning' | 'success' | 'error'; icon: typeof Clock; bgClass: string }> = {
  Pending: { label: 'Beklemede', variant: 'warning', icon: Clock, bgClass: 'bg-amber-500/20' },
  Approved: { label: 'Onayland\u0131', variant: 'success', icon: CheckCircle, bgClass: 'bg-emerald-500/20' },
  Rejected: { label: 'Reddedildi', variant: 'error', icon: XCircle, bgClass: 'bg-red-500/20' },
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
          <GlassCard variant="strong" padding="none" className="relative">
            {/* Header */}
            <div className="sticky top-0 z-10 p-6 pb-4 border-b border-white/10 bg-inherit backdrop-blur-xl">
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
                  <h2 id="excuse-detail-title" className="text-xl font-bold text-white truncate">
                    {excuse.courseName}
                  </h2>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onClose}
                  aria-label="Modalı kapat"
                  className="text-mtu-gray-400 hover:text-white shrink-0"
                >
                  <X className="w-5 h-5" />
                </Button>
              </div>
            </div>

            {/* Content */}
            <div className="p-6 space-y-6">
              {/* Status Banner */}
              <div className={`p-4 rounded-xl ${config.bgClass} border border-white/10`}>
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-full ${config.bgClass} flex items-center justify-center`}>
                    <StatusIcon className={`w-5 h-5 ${
                      excuse.status === 'Pending' ? 'text-amber-400' :
                      excuse.status === 'Approved' ? 'text-emerald-400' :
                      'text-red-400'
                    }`} />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-white">
                      {excuse.status === 'Pending' && '\u0130nceleme bekleniyor'}
                      {excuse.status === 'Approved' && 'Mazeret onayland\u0131'}
                      {excuse.status === 'Rejected' && 'Mazeret reddedildi'}
                    </p>
                    <p className="text-xs text-mtu-gray-400">
                      {excuse.reviewedAt
                        ? `${format(new Date(excuse.reviewedAt), 'd MMMM yyyy HH:mm', { locale: tr })}`
                        : 'Hen\u00fcz incelenmedi'
                      }
                    </p>
                  </div>
                </div>
              </div>

              {/* Session Date */}
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-mtu-turquoise-500/20 flex items-center justify-center">
                  <Calendar className="w-5 h-5 text-mtu-turquoise-400" />
                </div>
                <div>
                  <p className="text-xs text-mtu-gray-400">Oturum Tarihi</p>
                  <p className="text-sm font-medium text-white">
                    {format(new Date(excuse.sessionDate), 'd MMMM yyyy, EEEE', { locale: tr })}
                  </p>
                </div>
              </div>

              {/* Reason */}
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <MessageSquare className="w-4 h-4 text-mtu-gray-400" />
                  <span className="text-sm font-medium text-mtu-gray-400">Mazeret A\u00e7\u0131klamas\u0131</span>
                </div>
                <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                  <p className="text-sm text-white whitespace-pre-wrap">{excuse.reason}</p>
                </div>
              </div>

              {/* Document */}
              {excuse.documentPath && (
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <FileText className="w-4 h-4 text-mtu-gray-400" />
                    <span className="text-sm font-medium text-mtu-gray-400">Ekli Belge</span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full border-mtu-turquoise-500/30 text-mtu-turquoise-400"
                    onClick={() => window.open(excuse.documentPath!, '_blank')}
                  >
                    <FileText className="w-4 h-4 mr-2" />
                    Belgeyi G\u00f6r\u00fcnt\u00fcle
                    <ExternalLink className="w-3 h-3 ml-2" />
                  </Button>
                </div>
              )}

              {/* Rejection Reason */}
              {excuse.status === 'Rejected' && excuse.rejectionReason && (
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <XCircle className="w-4 h-4 text-red-400" />
                    <span className="text-sm font-medium text-red-400">Red Gerek\u00e7esi</span>
                  </div>
                  <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30">
                    <p className="text-sm text-red-300">{excuse.rejectionReason}</p>
                  </div>
                </div>
              )}

              {/* Reviewer */}
              {excuse.reviewedBy && (
                <div className="flex items-center gap-3 pt-4 border-t border-white/10">
                  <User className="w-4 h-4 text-mtu-gray-400" />
                  <span className="text-xs text-mtu-gray-400">
                    \u0130nceleyen: <span className="text-white">{excuse.reviewedBy}</span>
                  </span>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-6 pt-4 border-t border-white/10">
              <Button
                variant="outline"
                onClick={onClose}
                className="w-full border-white/20 text-white hover:bg-white/10"
              >
                Kapat
              </Button>
            </div>
          </GlassCard>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
