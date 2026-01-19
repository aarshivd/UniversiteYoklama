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
  const [notes, setNotes] = useState('');

  const handleSubmit = () => {
    const fullReason = notes
      ? `${reason}\n\nEk Açıklama: ${notes}`
      : reason;
    onConfirm(fullReason || 'Mazeret reddedildi');
  };

  const handleClose = () => {
    setReason('');
    setNotes('');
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
          className="border-red-500/30 bg-red-500/5"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-red-400 mt-0.5" />
            <div>
              <p className="text-white font-medium mb-1">
                {isBulk
                  ? `${selectedCount} mazeret reddedilecek`
                  : 'Bu mazeret reddedilecek'}
              </p>
              <p className="text-sm text-mtu-gray-400">
                Öğrenci bu açıklamayı görecektir. Lütfen net ve anlaşılır bir gerekçe belirtin.
              </p>
            </div>
          </div>
        </GlassCard>

        {/* Reason Input */}
        <div>
          <label className="block text-sm font-medium text-white mb-2">
            Ret Gerekçesi <span className="text-red-400">*</span>
          </label>
          <Textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Örn: Sunulan belge mazeret için yeterli değil..."
            rows={3}
            className="w-full"
          />
          <p className="text-xs text-mtu-gray-400 mt-1">
            {reason.length}/500 karakter
          </p>
        </div>

        {/* Additional Notes (Optional) */}
        <div>
          <label className="block text-sm font-medium text-white mb-2">
            Ek Açıklama (Opsiyonel)
          </label>
          <Textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Ek bilgi veya öneriler..."
            rows={2}
            className="w-full"
          />
        </div>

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
                <div className="w-4 h-4 border-2 border-red-400 border-t-transparent rounded-full animate-spin mr-2" />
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
