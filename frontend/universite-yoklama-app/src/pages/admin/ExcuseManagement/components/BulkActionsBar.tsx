'use client';

import { motion } from 'framer-motion';
import { CheckCircle, XCircle, X } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';

interface BulkActionsBarProps {
  selectedCount: number;
  onClear: () => void;
  onApproveAll: () => void;
  onRejectAll: () => void;
  isLoading: boolean;
}

export default function BulkActionsBar({
  selectedCount,
  onClear,
  onApproveAll,
  onRejectAll,
  isLoading,
}: BulkActionsBarProps) {
  if (selectedCount === 0) {
    return null;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
    >
      <GlassCard
        variant="light"
        padding="md"
        className="border-mtu-turquoise-500/30 bg-mtu-turquoise-500/5"
      >
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <Badge variant="info" size="lg">
              {selectedCount} seçili
            </Badge>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClear}
              className="text-mtu-gray-400"
            >
              <X className="w-4 h-4 mr-1" />
              Seçimi Temizle
            </Button>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              onClick={onRejectAll}
              disabled={isLoading}
              className="border-red-500/50 text-red-400 hover:bg-red-500/10"
            >
              <XCircle className="w-4 h-4 mr-2" />
              Tümünü Reddet
            </Button>
            <Button
              variant="primary"
              onClick={onApproveAll}
              disabled={isLoading}
            >
              <CheckCircle className="w-4 h-4 mr-2" />
              Tümünü Onayla
            </Button>
          </div>
        </div>
      </GlassCard>
    </motion.div>
  );
}

