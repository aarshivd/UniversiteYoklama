'use client';

import { useTranslation } from '@/hooks/useTranslation';

import {
  FileText,
  User,
  BookOpen,
  GraduationCap,
  Clock,
  MapPin,
  Calendar,
  CheckCircle,
  XCircle,
  FileImage,
  Download,
} from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { GlassCard } from '@/components/molecules/GlassCard';
import { fileUploadApi } from '@/services/api/fileUploadApi';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import type { Excuse } from '../types';
import { STATUS_LABELS } from '../types';

interface ExcuseDetailModalProps {
  excuse: Excuse;
  onClose: () => void;
  onApprove: () => void;
  onReject: () => void;
}

export default function ExcuseDetailModal({
  excuse,
  onClose,
  onApprove,
  onReject,
}: ExcuseDetailModalProps) {
  const { t } = useTranslation();
  const formatDate = (dateString?: string) => {
  
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  const formatTime = (timeString?: string) => {
  
    if (!timeString) return '-';
    return timeString.slice(0, 5);
  };

  const handleFileOpen = async (fileId: number, originalFileName: string, contentType: string) => {
  
    const isPreviewable = contentType.startsWith('image/') || contentType === 'application/pdf';

    try {
      const blob = await fileUploadApi.downloadExcuseFile(fileId);

      // Blob içeriğinin gerçekten dosya olduğunu doğrula
      if (blob.type === 'application/json' || blob.type === 'application/problem+json' || blob.size < 50) {
        console.error('[ExcuseDetail] Dosya indirme başarısız — sunucu hata döndü');
        alert('Dosya indirilemedi. Lütfen tekrar deneyin.');
        return;
      }

      const url = URL.createObjectURL(blob);

      if (isPreviewable) {
        window.open(url, '_blank');
      } else {
        const link = document.createElement('a');
        link.href = url;
        link.download = originalFileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      }
    } catch (err) {
      console.error('[ExcuseDetail] Dosya açılırken hata:', err);
      alert('Dosya açılırken hata oluştu.');
    }
  };

  const isPending = excuse.status === 'Pending';

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title="Mazeret Detayları"
      size="xl"
    >
      <div className="space-y-6">
        {/* Status */}
        <div className="flex items-center justify-between">
          <Badge
            variant={
              excuse.status === 'Approved'
                ? 'success'
                : excuse.status === 'Rejected'
                ? 'error'
                : 'warning'
            }
            size="lg"
          >
            {STATUS_LABELS[excuse.status || 'Pending']}
          </Badge>
          <span className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
            Mazeret #{excuse.id}
          </span>
        </div>

        {/* Student Info */}
        <GlassCard variant="light" padding="md" className="border border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/20">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-1.5 rounded-lg bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10">
              <User className="w-4 h-4 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
            </div>
            <h4 className="text-mtu-navy-900 dark:text-white font-medium">Öğrenci Bilgileri</h4>
          </div>
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-gradient-to-br from-mtu-turquoise-400 to-mtu-turquoise-600 flex items-center justify-center text-white text-xl font-bold shadow-sm">
              {excuse.studentName?.charAt(0) || 'Ö'}
            </div>
            <div>
              <p className="text-mtu-navy-900 dark:text-white font-medium text-lg">{excuse.studentName}</p>
              <p className="text-mtu-gray-500 dark:text-mtu-gray-400">{excuse.studentNumber}</p>
            </div>
          </div>
        </GlassCard>

        {/* Session Info */}
        <GlassCard variant="light" padding="md" className="border border-mtu-navy-200/30 dark:border-mtu-navy-500/20">
          <div className="flex items-center gap-3 mb-4">
            <div className={`p-1.5 rounded-lg bg-linear-to-br ${excuse.isExam ? 'from-red-100 to-red-50 dark:from-red-500/20 dark:to-red-400/10' : 'from-mtu-navy-100 to-mtu-navy-50 dark:from-mtu-navy-500/20 dark:to-mtu-navy-400/10'}`}>
              {excuse.isExam ? (
                <GraduationCap className="w-4 h-4 text-red-600 dark:text-red-400" />
              ) : (
                <BookOpen className="w-4 h-4 text-mtu-navy-600 dark:text-mtu-navy-300" />
              )}
            </div>
            <h4 className="text-mtu-navy-900 dark:text-white font-medium">
              {excuse.isExam ? `${excuse.examTypeName || 'Sınav'} Sınavı Bilgileri` : 'Oturum Bilgileri'}
            </h4>
          </div>
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <BookOpen className="w-4 h-4 text-mtu-navy-500 dark:text-mtu-navy-300" />
              <div>
                <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">{t('courses.title')}</p>
                <p className="text-mtu-navy-900 dark:text-white">
                  {excuse.courseName} ({excuse.courseCode})
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Calendar className="w-4 h-4 text-mtu-navy-500 dark:text-mtu-navy-300" />
              <div>
                <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">Tarih</p>
                <p className="text-mtu-navy-900 dark:text-white">{formatDate(excuse.sessionDate)}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Clock className="w-4 h-4 text-mtu-navy-500 dark:text-mtu-navy-300" />
              <div>
                <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">Saat</p>
                <p className="text-mtu-navy-900 dark:text-white">
                  {formatTime(excuse.sessionStartTime)} - {formatTime(excuse.sessionEndTime)}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <MapPin className="w-4 h-4 text-mtu-navy-500 dark:text-mtu-navy-300" />
              <div>
                <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">{t('exam.classroom')}</p>
                <p className="text-mtu-navy-900 dark:text-white">
                  {excuse.classroomName} - {excuse.buildingName}
                </p>
              </div>
            </div>
          </div>
        </GlassCard>

        {/* Excuse Reason */}
        <GlassCard variant="light" padding="md" className="border border-mtu-gold-200/30 dark:border-mtu-gold-500/20">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-1.5 rounded-lg bg-linear-to-br from-mtu-gold-100 to-mtu-gold-50 dark:from-mtu-gold-500/20 dark:to-mtu-gold-400/10">
              <FileText className="w-4 h-4 text-mtu-gold-600 dark:text-mtu-gold-400" />
            </div>
            <h4 className="text-mtu-navy-900 dark:text-white font-medium">Mazeret Gerekçesi</h4>
          </div>
          <p className="text-mtu-gray-600 dark:text-mtu-gray-300">{excuse.reason || 'Gerekçe belirtilmemiş'}</p>

          <div className="mt-4">
            {excuse.files && excuse.files.length > 0 ? (
              <div className="space-y-2">
                <div className="flex items-center gap-2 mb-2">
                  <FileImage className="w-4 h-4 text-mtu-gold-500 dark:text-mtu-gold-400" />
                  <span className="text-sm font-medium text-mtu-gray-600 dark:text-mtu-gray-300">
                    Ekli Belgeler ({excuse.files.length})
                  </span>
                </div>
                {excuse.files.map((file) => {
  
                  const isPreviewable = file.contentType?.startsWith('image/') || file.contentType === 'application/pdf';
                  return (
                    <div
                      key={file.id}
                      className="p-3 rounded-lg bg-mtu-gold-50/50 dark:bg-white/5 border border-mtu-gold-200/30 dark:border-mtu-gold-500/20 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText className="w-4 h-4 text-mtu-gold-500 dark:text-mtu-gold-400 shrink-0" />
                        <span className="text-sm text-mtu-gray-600 dark:text-mtu-gray-300 truncate">
                          {file.originalFileName}
                        </span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleFileOpen(file.id, file.originalFileName, file.contentType)}
                        className="shrink-0"
                      >
                        {isPreviewable ? (
                          <>
                            <FileImage className="w-3 h-3 mr-1" />
                            Görüntüle
                          </>
                        ) : (
                          <>
                            <Download className="w-3 h-3 mr-1" />
                            İndir
                          </>
                        )}
                      </Button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-3 rounded-lg bg-mtu-navy-50/30 dark:bg-white/5 border border-mtu-navy-200/30 dark:border-white/10">
                <span className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">Ek belge eklenmemiş</span>
              </div>
            )}
          </div>
        </GlassCard>

        {/* Review Info */}
        {excuse.reviewedAt && (
          <GlassCard variant="light" padding="md" className="border border-mtu-navy-200/30 dark:border-mtu-navy-500/20">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-1.5 rounded-lg bg-linear-to-br from-mtu-navy-100 to-mtu-navy-50 dark:from-mtu-navy-500/20 dark:to-mtu-navy-400/10">
                <Clock className="w-4 h-4 text-mtu-navy-600 dark:text-mtu-navy-300" />
              </div>
              <h4 className="text-mtu-navy-900 dark:text-white font-medium">Değerlendirme Bilgileri</h4>
            </div>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <User className="w-4 h-4 text-mtu-navy-500 dark:text-mtu-navy-300" />
                <div>
                  <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">Değerlendiren</p>
                  <p className="text-mtu-navy-900 dark:text-white">{excuse.reviewerName || '-'}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Clock className="w-4 h-4 text-mtu-navy-500 dark:text-mtu-navy-300" />
                <div>
                  <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">Tarih</p>
                  <p className="text-mtu-navy-900 dark:text-white">{formatDate(excuse.reviewedAt)}</p>
                </div>
              </div>
              {excuse.adminResponse && (
                <div className="mt-2 p-3 rounded-lg bg-mtu-navy-50/50 dark:bg-white/5 border border-mtu-navy-200/30 dark:border-mtu-navy-500/20">
                  <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400 mb-1">Yanıt</p>
                  <p className="text-mtu-gray-600 dark:text-mtu-gray-300">{excuse.adminResponse}</p>
                </div>
              )}
            </div>
          </GlassCard>
        )}

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t border-mtu-navy-100/50 dark:border-white/10">
          {isPending && (
            <>
              <Button
                variant="danger"
                onClick={onReject}
              >
                <XCircle className="w-4 h-4 mr-2" />
                Reddet
              </Button>
              <Button variant="primary" onClick={onApprove}>
                <CheckCircle className="w-4 h-4 mr-2" />
                Onayla
              </Button>
            </>
          )}
        </div>
      </div>
    </Modal>
  );
}
