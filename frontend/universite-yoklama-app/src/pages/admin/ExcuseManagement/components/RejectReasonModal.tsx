'use client';

import { useState } from 'react';
import { AlertTriangle, XCircle } from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Textarea } from '@/components/atoms/Textarea';
import { Button } from '@/components/atoms/Button';

interface RejectReasonModalProps {
  isOpen: boolean;
  isBulk?: boolean;
  selectedCount?: number;
  onClose: () => void;
  onConfirm: (reason: string) => void;
  isLoading: boolean;
}

export default function RejectReasonModal({
  isOpen,
  isBulk,
  selectedCount,
  onClose,
  onConfirm,
  isLoading,
}: RejectReasonModalProps) {
  const [reason, setReason] = useState('');

  const handleSubmit = () => {
    onConfirm(reason || 'Mazeret reddedildi');
  };

  const handleClose = () => {
    setReason('');
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={isBulk ? `${selectedCount} Mazereti Reddet` : 'Mazereti Reddet'}
      size="md"
    >
      <div className="space-y-4">
        {/* Warning */}
        <GlassCard
          variant="light"
          padding="md"
          className="border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/10"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400 mt-0.5" />
            <div>
              <p className="text-mtu-navy-900 dark:text-white font-medium mb-1">
                {isBulk
                  ? `${selectedCount} mazeret reddedilecek`
                  : 'Bu mazeret reddedilecek'}
              </p>
              <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
                Öğrenci bu açıklamayı görecektir. Lütfen net ve anlaşılır bir gerekçe belirtin.
              </p>
            </div>
          </div>
        </GlassCard>

        {/* Reason Input */}
        <div>
          <label className="block text-sm font-medium text-mtu-navy-900 dark:text-white mb-2">
            Ret Gerekçesi <span className="text-red-600 dark:text-red-400">*</span>
          </label>
          <Textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Örn: Sunulan belge mazeret için yeterli değil..."
            rows={3}
            className="w-full"
          />
          <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mt-1">
            {reason.length}/500 karakter
          </p>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t border-mtu-gray-200 dark:border-white/10">
          <Button
            variant="outline"
            onClick={handleClose}
            disabled={isLoading}
            className="border-mtu-gray-300 dark:border-white/20"
          >
            İptal
          </Button>
          <Button
            variant="outline"
            onClick={handleSubmit}
            disabled={isLoading || !reason.trim()}
            className="border-red-500/50 text-red-600 dark:text-red-400 hover:bg-red-500/10"
          >
            {isLoading ? (
              <>
                <div className="w-4 h-4 border-2 border-red-600 dark:border-red-400 border-t-transparent rounded-full animate-spin mr-2" />
                Reddediliyor...
              </>
            ) : (
              <>
                <XCircle className="w-4 h-4 mr-2" />
                {isBulk ? `${selectedCount} Mazereti` : 'Mazereti'} Reddet
              </>
            )}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
