'use client';

import { useState } from 'react';
import { XCircle, AlertTriangle } from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Textarea } from '@/components/atoms/Textarea';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';
import { useTranslation } from '@/hooks/useTranslation';
import type { DeviceChangeRequest } from '../types';

interface RejectReasonModalProps {
  request: DeviceChangeRequest;
  isOpen: boolean;
  isLoading: boolean;
  onClose: () => void;
  onConfirm: (reason: string, adminNotes?: string) => void;
}

export default function RejectReasonModal({
  request,
  isOpen,
  isLoading,
  onClose,
  onConfirm,
}: RejectReasonModalProps) {
  const [reason, setReason] = useState('');
  const [adminNotes, setAdminNotes] = useState('');
  const [error, setError] = useState('');
  const { t } = useTranslation();

  const handleSubmit = () => {
    if (!reason.trim()) {
      setError(t('admin.rejectReasonRequired'));
      return;
    }
    onConfirm(reason.trim(), adminNotes.trim() || undefined);
  };

  const handleClose = () => {
    setReason('');
    setAdminNotes('');
    setError('');
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={t('admin.rejectRequestTitle')}
      size="md"
    >
      <div className="space-y-6">
        {}
        <GlassCard
          variant="light"
          padding="md"
          className="border-mtu-orange-300 dark:border-mtu-orange-500/30 bg-mtu-orange-50 dark:bg-mtu-orange-500/5"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-mtu-orange-500 dark:text-mtu-orange-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-mtu-orange-600 dark:text-mtu-orange-400 font-medium">{t('admin.warning')}</p>
              <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400 mt-1">
                {t('admin.rejectWarningDesc', { studentName: request.studentName ?? '' })}
              </p>
            </div>
          </div>
        </GlassCard>

        {}
        <Textarea
          label={t('admin.rejectReasonLabel')}
          value={reason}
          onChange={(e) => {
            setReason(e.target.value);
            setError('');
          }}
          placeholder={t('admin.rejectReasonPlaceholder')}
          error={error}
          hint={t('admin.rejectReasonHint')}
          variant="glass"
          rows={4}
        />

        {}
        <Textarea
          label={t('admin.adminNotesLabel')}
          value={adminNotes}
          onChange={(e) => setAdminNotes(e.target.value)}
          placeholder={t('admin.adminNotesPlaceholder')}
          hint={t('admin.adminNotesHint')}
          variant="glass"
          rows={3}
        />

        {}
        <div className="flex justify-end gap-3 pt-4 border-t border-mtu-navy-100/50 dark:border-white/10">
          <Button
            variant="danger"
            onClick={handleSubmit}
            disabled={isLoading || !reason.trim()}
          >
            {isLoading ? (
              <>
                <Spinner size="sm" className="mr-2" />
                {t('admin.rejecting')}
              </>
            ) : (
              <>
                <XCircle className="w-4 h-4 mr-2" />
                {t('admin.rejectRequestTitle')}
              </>
            )}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

