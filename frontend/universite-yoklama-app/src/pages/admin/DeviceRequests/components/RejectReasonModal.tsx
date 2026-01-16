'use client';

import { useState } from 'react';
import { XCircle, AlertTriangle } from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { GlassCard } from '@/components/molecules/GlassCard';
import { FormField } from '@/components/molecules/FormField';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';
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

  const handleSubmit = () => {
    if (!reason.trim()) {
      setError('Red gerekçesi zorunludur');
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
      title="Talebi Reddet"
      size="md"
    >
      <div className="space-y-6">
        {/* Warning */}
        <GlassCard
          variant="light"
          padding="md"
          className="border-red-500/30 bg-red-500/5"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-red-400 font-medium">Dikkat</p>
              <p className="text-sm text-mtu-gray-400 mt-1">
                Bu işlem geri alınamaz. <strong className="text-white">{request.studentName}</strong> adlı öğrencinin cihaz değişiklik talebi reddedilecektir.
              </p>
            </div>
          </div>
        </GlassCard>

        {/* Reason */}
        <FormField
          label="Red Gerekçesi"
          error={error}
          required
          hint="Öğrenciye gösterilecek gerekçe"
        >
          <textarea
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              setError('');
            }}
            placeholder="Talebin neden reddedildiğini açıklayın..."
            className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder:text-mtu-gray-500 focus:outline-none focus:ring-2 focus:ring-mtu-turquoise-500 focus:border-transparent min-h-[100px] resize-none"
          />
        </FormField>

        {/* Admin Notes */}
        <FormField
          label="Yönetici Notu"
          hint="Sadece yöneticiler görebilir (isteğe bağlı)"
        >
          <textarea
            value={adminNotes}
            onChange={(e) => setAdminNotes(e.target.value)}
            placeholder="İç notlar..."
            className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder:text-mtu-gray-500 focus:outline-none focus:ring-2 focus:ring-mtu-turquoise-500 focus:border-transparent min-h-[80px] resize-none"
          />
        </FormField>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
          <Button
            variant="outline"
            onClick={handleClose}
            disabled={isLoading}
            className="border-white/20"
          >
            İptal
          </Button>
          <Button
            variant="outline"
            onClick={handleSubmit}
            disabled={isLoading || !reason.trim()}
            className="border-red-500/50 text-red-400 hover:bg-red-500/10"
          >
            {isLoading ? (
              <>
                <Spinner size="sm" className="mr-2" />
                Reddediliyor...
              </>
            ) : (
              <>
                <XCircle className="w-4 h-4 mr-2" />
                Talebi Reddet
              </>
            )}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
