'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ClipboardList, CheckCircle2, XCircle, FileText, Eye, Calendar, Clock, MapPin, User } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Modal } from '@/components/organisms/Modal';
import { FormField } from '@/components/molecules/FormField';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { Spinner } from '@/components/atoms/Spinner';
import { Textarea } from '@/components/atoms/Textarea';
import { toast } from '@/components/molecules/Toast';
import { handleApiError } from '@/utils/errorHandler';
import { excusesApi } from '@/services/api/excusesApi';
import { fileUploadApi } from '@/services/api/fileUploadApi';
import { useTranslation } from '@/hooks/useTranslation';
import type { Excuse } from '@/types/excuse.types';

export default function TeacherExcuseApprovals() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const [selected, setSelected] = useState<Excuse | null>(null);
  const [rejecting, setRejecting] = useState<Excuse | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const { data: pendingPage, isLoading, error, refetch } = useQuery({
    queryKey: ['teacher', 'excuses', 'pending'],
    queryFn: () => excusesApi.getPendingForTeacher(1, 50),
    staleTime: 30_000,
  });

  const pendingList = pendingPage?.items ?? [];

  const approveMutation = useMutation({
    mutationFn: (excuseId: number) => excusesApi.reviewByTeacher(excuseId, { isApproved: true }),
    onSuccess: () => {
      toast.success(t('excuse.approvedToast'));
      queryClient.invalidateQueries({ queryKey: ['teacher', 'excuses'] });
      setSelected(null);
    },
    onError: (err) => handleApiError(err, { defaultMessage: t('excuse.approveError') }),
  });

  const rejectMutation = useMutation({
    mutationFn: ({ excuseId, reason }: { excuseId: number; reason: string }) =>
      excusesApi.reviewByTeacher(excuseId, { isApproved: false, adminResponse: reason }),
    onSuccess: () => {
      toast.success(t('excuse.rejectedToast'));
      queryClient.invalidateQueries({ queryKey: ['teacher', 'excuses'] });
      setRejecting(null);
      setSelected(null);
      setRejectReason('');
    },
    onError: (err) => handleApiError(err, { defaultMessage: t('excuse.rejectError') }),
  });

  const handleOpenDetail = (e: Excuse) => setSelected(e);

  const handleApprove = (e: Excuse) => {
    approveMutation.mutate(e.id);
  };

  const handleOpenReject = (e: Excuse) => {
    setRejecting(e);
    setRejectReason('');
  };

  const handleConfirmReject = () => {
    if (!rejecting) return;
    if (rejectReason.trim().length < 3) {
      toast.error(t('excuse.rejectReasonRequired'));
      return;
    }
    rejectMutation.mutate({ excuseId: rejecting.id, reason: rejectReason.trim() });
  };

  const handleFileOpen = async (fileId: number, fileName: string, contentType: string) => {
    try {
      const blob = await fileUploadApi.downloadExcuseFile(fileId);
      const url = URL.createObjectURL(blob);
      const previewable = contentType.startsWith('image/') || contentType === 'application/pdf';
      if (previewable) {
        window.open(url, '_blank');
        setTimeout(() => URL.revokeObjectURL(url), 60_000);
      } else {
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      }
    } catch {
      toast.error(t('excuse.fileOpenError'));
    }
  };

  const formatDate = (s?: string) => (s ? new Date(s).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' }) : '-');
  const formatTime = (s?: string) => (s ? new Date(s).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) : '');
  const formatSize = (b: number) => (b < 1024 ? `${b} B` : b < 1024 * 1024 ? `${(b / 1024).toFixed(1)} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <GlassCard variant="gradient" padding="lg" shadow="lg">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="p-2.5 rounded-xl bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20 shadow-sm">
              <ClipboardList className="w-7 h-7 text-mtu-turquoise-600 dark:text-mtu-turquoise-300" />
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-bold text-white">{t('excuse.teacherApprovalsTitle')}</h1>
                <Badge variant="warning">{t('excuse.pendingCount', { count: pendingList.length })}</Badge>
              </div>
              <p className="text-mtu-gray-200 dark:text-mtu-gray-300 mt-1">
                {t('excuse.teacherApprovalsDesc')}
              </p>
            </div>
          </div>
        </div>
      </GlassCard>

      {isLoading ? (
        <div className="flex items-center justify-center py-16"><Spinner size="lg" /></div>
      ) : error ? (
        <GlassCard variant="light" padding="lg">
          <p className="text-center text-mtu-gray-500">{t('excuse.loadErrorMessage')}</p>
          <div className="flex justify-center mt-4"><Button onClick={() => refetch()}>{t('common.retry')}</Button></div>
        </GlassCard>
      ) : pendingList.length === 0 ? (
        <GlassCard variant="light" padding="lg">
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <CheckCircle2 className="w-12 h-12 text-mtu-turquoise-400 mb-3" />
            <h3 className="text-lg font-medium text-mtu-navy-900 dark:text-white mb-2">{t('excuse.noPending')}</h3>
            <p className="text-mtu-gray-500 dark:text-mtu-gray-400">{t('excuse.noPendingDesc')}</p>
          </div>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {pendingList.map((ex) => (
            <GlassCard key={ex.id} variant="light" padding="md" className="hover:shadow-lg transition">
              <div className="flex flex-col md:flex-row md:items-start gap-3 md:justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-2">
                    <User className="w-4 h-4 text-mtu-turquoise-600 flex-shrink-0" />
                    <p className="font-medium text-mtu-navy-900 dark:text-white truncate">{ex.studentName ?? t('excuse.unknownStudent')}</p>
                    {ex.studentNumber && <Badge variant="secondary" size="sm">{ex.studentNumber}</Badge>}
                  </div>
                  <div className="text-sm text-mtu-gray-600 dark:text-mtu-gray-300 space-y-1">
                    <div className="flex items-center gap-2"><FileText className="w-3.5 h-3.5" /> {ex.courseCode} • {ex.courseName}</div>
                    <div className="flex items-center gap-2"><Calendar className="w-3.5 h-3.5" /> {formatDate(ex.sessionDate)} <Clock className="w-3.5 h-3.5 ml-1" /> {formatTime(ex.sessionStartTime)}-{formatTime(ex.sessionEndTime)}</div>
                    {ex.classroomName && <div className="flex items-center gap-2"><MapPin className="w-3.5 h-3.5" /> {ex.classroomName}{ex.buildingName ? `, ${ex.buildingName}` : ''}</div>}
                    {ex.files && ex.files.length > 0 && (
                      <Badge variant="info" size="sm" className="mt-1">{t('excuse.hasDocument')}: {ex.files.length}</Badge>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button variant="ghost" size="sm" onClick={() => handleOpenDetail(ex)}><Eye className="w-4 h-4 mr-1" />{t('excuse.detail')}</Button>
                  <Button variant="success" size="sm" onClick={() => handleApprove(ex)} disabled={approveMutation.isPending}>
                    <CheckCircle2 className="w-4 h-4 mr-1" />{t('excuse.approve')}
                  </Button>
                  <Button variant="danger" size="sm" onClick={() => handleOpenReject(ex)} disabled={rejectMutation.isPending}>
                    <XCircle className="w-4 h-4 mr-1" />{t('excuse.reject')}
                  </Button>
                </div>
              </div>
            </GlassCard>
          ))}
        </div>
      )}

      {selected && (
        <Modal isOpen={true} onClose={() => setSelected(null)} title={t('excuse.detailTitle')} size="lg">
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
              <div><span className="text-mtu-gray-500">{t('excuse.studentLabel')}:</span> <span className="font-medium text-mtu-navy-900 dark:text-white">{selected.studentName} ({selected.studentNumber})</span></div>
              <div><span className="text-mtu-gray-500">{t('excuse.courseLabel')}:</span> <span className="font-medium text-mtu-navy-900 dark:text-white">{selected.courseCode} • {selected.courseName}</span></div>
              <div><span className="text-mtu-gray-500">{t('excuse.sessionLabel')}:</span> <span className="text-mtu-navy-900 dark:text-white">{formatDate(selected.sessionDate)} {formatTime(selected.sessionStartTime)}-{formatTime(selected.sessionEndTime)}</span></div>
              {selected.classroomName && <div><span className="text-mtu-gray-500">{t('excuse.classroomLabel')}:</span> <span className="text-mtu-navy-900 dark:text-white">{selected.classroomName}{selected.buildingName ? `, ${selected.buildingName}` : ''}</span></div>}
            </div>
            <div className="p-3 rounded-lg bg-mtu-gold-50/40 dark:bg-mtu-gold-500/10 border border-mtu-gold-200/40 dark:border-mtu-gold-500/20">
              <p className="text-xs uppercase tracking-wide text-mtu-gold-700 dark:text-mtu-gold-300 mb-1">{t('excuse.reasonHeader')}</p>
              <p className="text-sm text-mtu-navy-800 dark:text-mtu-gray-100 whitespace-pre-wrap">{selected.reason || '-'}</p>
            </div>
            {selected.files && selected.files.length > 0 && (
              <div>
                <p className="text-xs uppercase tracking-wide text-mtu-gray-500 mb-2">{t('excuse.attachmentsHeader')} ({selected.files.length})</p>
                <div className="space-y-2">
                  {selected.files.map((f) => (
                    <div key={f.id} className="flex items-center justify-between p-2.5 rounded-lg bg-mtu-turquoise-50/30 dark:bg-mtu-turquoise-900/10 border border-mtu-turquoise-200/40 dark:border-mtu-turquoise-500/20">
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText className="w-4 h-4 text-mtu-turquoise-500 flex-shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-mtu-navy-900 dark:text-white truncate">{f.originalFileName}</p>
                          <p className="text-xs text-mtu-gray-500">{formatSize(f.fileSize)}</p>
                        </div>
                      </div>
                      <Button variant="ghost" size="sm" onClick={() => handleFileOpen(f.id, f.originalFileName, f.contentType)}>
                        <Eye className="w-4 h-4 mr-1" />{t('excuse.view')}
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="flex justify-end gap-2 pt-3 border-t border-mtu-navy-100/50 dark:border-white/10">
              <Button variant="ghost" onClick={() => setSelected(null)}>{t('common.close')}</Button>
              <Button variant="danger" onClick={() => handleOpenReject(selected)} disabled={rejectMutation.isPending}>
                <XCircle className="w-4 h-4 mr-1" />{t('excuse.reject')}
              </Button>
              <Button variant="success" onClick={() => handleApprove(selected)} disabled={approveMutation.isPending}>
                <CheckCircle2 className="w-4 h-4 mr-1" />{t('excuse.approve')}
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {rejecting && (
        <Modal isOpen={true} onClose={() => setRejecting(null)} title={t('excuse.rejectExcuseTitle')} size="md">
          <div className="space-y-4">
            <p className="text-sm text-mtu-gray-600 dark:text-mtu-gray-300">{t('excuse.rejectStudentInfo', { name: rejecting.studentName ?? '' })}</p>
            <FormField label={t('excuse.rejectReasonLabel')} required>
              <Textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder={t('excuse.rejectReasonPlaceholder')}
                rows={4}
                maxLength={2000}
              />
            </FormField>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={() => setRejecting(null)} disabled={rejectMutation.isPending}>{t('common.cancel')}</Button>
              <Button variant="danger" onClick={handleConfirmReject} isLoading={rejectMutation.isPending}>{t('excuse.reject')}</Button>
            </div>
          </div>
        </Modal>
      )}
    </motion.div>
  );
}
