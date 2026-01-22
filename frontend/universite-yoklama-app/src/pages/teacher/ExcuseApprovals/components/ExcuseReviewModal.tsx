'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X, User, Calendar, BookOpen, Beaker, FileText,
  Check, XCircle, RefreshCw, Eye
} from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import DocumentPreview from './DocumentPreview';
import type { ExcuseRequest, ExcuseReviewRequest } from '../types';
import { statusConfig, sessionTypeConfig } from '../types';

interface ExcuseReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  excuse: ExcuseRequest | null;
  onReview: (excuseId: number, request: ExcuseReviewRequest) => Promise<void>;
  isReviewing: boolean;
}

export default function ExcuseReviewModal({
  isOpen,
  onClose,
  excuse,
  onReview,
  isReviewing,
}: ExcuseReviewModalProps) {
  const [rejectionReason, setRejectionReason] = useState('');
  const [isDocumentPreviewOpen, setIsDocumentPreviewOpen] = useState(false);

  if (!excuse) return null;

  // Default config for safety
  const defaultStatusConfig = {
    label: 'Bilinmiyor',
    color: 'text-mtu-gray-400',
    bgColor: 'bg-mtu-gray-500/20',
    borderColor: 'border-mtu-gray-500/30',
  };

  const defaultTypeConfig = {
    label: 'Bilinmiyor',
    color: 'text-mtu-gray-400',
    bgColor: 'bg-mtu-gray-500/20',
  };

  const sConfig = statusConfig[excuse.status] ?? defaultStatusConfig;
  const typeConfig = sessionTypeConfig[excuse.sessionType] ?? defaultTypeConfig;
  const isPending = excuse.status === 'Pending';

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('tr-TR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  };

  const handleApprove = async () => {
    await onReview(excuse.id, { status: 'Approved' });
  };

  const handleReject = async () => {
    if (!rejectionReason.trim()) {
      return;
    }
    await onReview(excuse.id, { status: 'Rejected', rejectionReason: rejectionReason.trim() });
  };

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
            />

            {/* Modal */}
            <motion.div
              initial={{ opacity: 0, x: '100%' }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed right-0 top-0 h-full w-full max-w-lg bg-mtu-navy-800 border-l border-white/10 z-50 flex flex-col"
            >
              {/* Header */}
              <div className="p-4 border-b border-white/10">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${sConfig.bgColor}`}>
                      <User className={`w-5 h-5 ${sConfig.color}`} />
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-white">
                        {excuse.studentName}
                      </h2>
                      <p className="text-sm text-mtu-gray-400">
                        {excuse.studentNumber}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={onClose}
                    className="text-mtu-gray-400 hover:text-white"
                  >
                    <X className="w-5 h-5" />
                  </Button>
                </div>
              </div>

              {/* Content */}
              <div className="flex-1 overflow-y-auto p-4 space-y-6">
                {/* Status */}
                <Badge
                  variant="default"
                  size="sm"
                  className={`${sConfig.bgColor} ${sConfig.borderColor}`}
                >
                  <span className={sConfig.color}>{sConfig.label}</span>
                </Badge>

                {/* Course & Session Info */}
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-mtu-gray-300">Ders Bilgisi</h3>
                  <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                    <div className="flex items-center gap-2 mb-2">
                      <BookOpen className="w-4 h-4 text-mtu-turquoise-400" />
                      <span className="text-white font-medium">
                        {excuse.courseCode} - {excuse.courseName}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-sm text-mtu-gray-400">
                      <Badge
                        variant="default"
                        size="xs"
                        className={typeConfig.bgColor}
                      >
                        <span className={typeConfig.color}>
                          {excuse.sessionType === 'Theoretical' ? (
                            <BookOpen className="w-3 h-3 inline mr-1" />
                          ) : (
                            <Beaker className="w-3 h-3 inline mr-1" />
                          )}
                          {typeConfig.label}
                        </span>
                      </Badge>
                      <div className="flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        <span>{formatDate(excuse.sessionDate)}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Reason */}
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-mtu-gray-300">Mazeret Açıklaması</h3>
                  <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                    <p className="text-white whitespace-pre-wrap">{excuse.reason}</p>
                  </div>
                </div>

                {/* Document */}
                {excuse.documentPath && (
                  <div className="space-y-3">
                    <h3 className="text-sm font-semibold text-mtu-gray-300">Ek Belge</h3>
                    <button
                      onClick={() => setIsDocumentPreviewOpen(true)}
                      className="w-full p-4 rounded-xl bg-mtu-turquoise-500/10 border border-mtu-turquoise-500/30 hover:bg-mtu-turquoise-500/20 transition-colors text-left"
                    >
                      <div className="flex items-center gap-3">
                        <FileText className="w-8 h-8 text-mtu-turquoise-400" />
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-white truncate">
                            {excuse.documentName || 'Belge'}
                          </p>
                          <p className="text-xs text-mtu-turquoise-400">
                            Görüntülemek için tıklayın
                          </p>
                        </div>
                        <Eye className="w-5 h-5 text-mtu-turquoise-400" />
                      </div>
                    </button>
                  </div>
                )}

                {/* Previous review info */}
                {!isPending && (
                  <div className="space-y-3">
                    <h3 className="text-sm font-semibold text-mtu-gray-300">İnceleme Bilgisi</h3>
                    <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-2">
                      {excuse.reviewedAt && (
                        <p className="text-sm text-mtu-gray-400">
                          İnceleme Tarihi: {formatDate(excuse.reviewedAt)}
                        </p>
                      )}
                      {excuse.reviewedBy && (
                        <p className="text-sm text-mtu-gray-400">
                          İnceleyen: {excuse.reviewedBy}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Rejection reason display */}
                {excuse.status === 'Rejected' && excuse.rejectionReason && (
                  <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30">
                    <p className="text-xs text-red-400 font-medium mb-1">Red Nedeni:</p>
                    <p className="text-sm text-red-300">{excuse.rejectionReason}</p>
                  </div>
                )}

                {/* Rejection reason input for pending */}
                {isPending && (
                  <div className="space-y-3">
                    <h3 className="text-sm font-semibold text-mtu-gray-300">
                      Red Nedeni (Opsiyonel)
                    </h3>
                    <textarea
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      placeholder="Mazereti reddetme nedeninizi yazın..."
                      className="w-full h-24 p-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder:text-mtu-gray-500 resize-none focus:outline-none focus:ring-2 focus:ring-mtu-turquoise-500/50"
                    />
                    <p className="text-xs text-mtu-gray-500">
                      Mazereti reddetmek için bir neden belirtmeniz gerekir
                    </p>
                  </div>
                )}

                {/* Request date */}
                <p className="text-xs text-mtu-gray-500 text-center">
                  Talep tarihi: {formatDate(excuse.createdAt)}
                </p>
              </div>

              {/* Actions */}
              {isPending && (
                <div className="flex gap-3 p-4 border-t border-white/10 bg-white/5">
                  <Button
                    variant="ghost"
                    className="flex-1 text-red-400 hover:bg-red-500/10 border border-red-500/30"
                    onClick={handleReject}
                    disabled={isReviewing || !rejectionReason.trim()}
                  >
                    {isReviewing ? (
                      <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <XCircle className="w-4 h-4 mr-2" />
                    )}
                    Reddet
                  </Button>
                  <Button
                    variant="turquoise"
                    className="flex-1"
                    onClick={handleApprove}
                    disabled={isReviewing}
                  >
                    {isReviewing ? (
                      <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <Check className="w-4 h-4 mr-2" />
                    )}
                    Onayla
                  </Button>
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Document Preview */}
      {excuse.documentPath && (
        <DocumentPreview
          isOpen={isDocumentPreviewOpen}
          onClose={() => setIsDocumentPreviewOpen(false)}
          documentPath={excuse.documentPath}
          documentName={excuse.documentName}
        />
      )}
    </>
  );
}
