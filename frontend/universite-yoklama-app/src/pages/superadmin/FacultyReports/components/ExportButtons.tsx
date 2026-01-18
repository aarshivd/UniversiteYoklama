'use client';

import { Download, FileText, Table, FileSpreadsheet } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { toast } from '@/components/molecules/Toast';
import type { ExportFormat } from '../types';

interface ExportButtonsProps {
  onExport: (format: ExportFormat) => void;
  isLoading?: boolean;
}

const exportOptions = [
  {
    format: 'pdf' as ExportFormat,
    label: 'PDF',
    icon: FileText,
    description: 'Detaylı rapor',
  },
  {
    format: 'excel' as ExportFormat,
    label: 'Excel',
    icon: Table,
    description: 'Tablo formatı',
  },
  {
    format: 'csv' as ExportFormat,
    label: 'CSV',
    icon: FileSpreadsheet,
    description: 'Ham veri',
  },
];

export default function ExportButtons({ onExport, isLoading }: ExportButtonsProps) {
  const handleExport = (format: ExportFormat) => {
    // For now, show a toast since export functionality would need backend support
    toast.success(`${format.toUpperCase()} raporu hazırlanıyor...`);
    onExport(format);
  };

  return (
    <GlassCard variant="light" padding="md">
      <div className="flex items-center gap-3 mb-4">
        <div className="p-2 rounded-lg bg-mtu-turquoise-500/20">
          <Download className="w-5 h-5 text-mtu-turquoise-400" />
        </div>
        <div>
          <h3 className="text-white font-semibold">Rapor İndir</h3>
          <p className="text-sm text-mtu-gray-400">Farklı formatlarda dışa aktar</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {exportOptions.map((option) => {
          const Icon = option.icon;
          return (
            <Button
              key={option.format}
              variant="outline"
              className="flex flex-col items-center gap-2 py-4 h-auto border-white/20 hover:bg-white/10"
              onClick={() => handleExport(option.format)}
              disabled={isLoading}
            >
              <Icon className="w-6 h-6 text-mtu-turquoise-400" />
              <span className="text-white font-medium">{option.label}</span>
              <span className="text-xs text-mtu-gray-400">{option.description}</span>
            </Button>
          );
        })}
      </div>
    </GlassCard>
  );
}
