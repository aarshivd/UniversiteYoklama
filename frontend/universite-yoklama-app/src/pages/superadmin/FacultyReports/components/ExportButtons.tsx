'use client';

// ═══════════════════════════════════════════════════════════════════════════════
// EXPORT BUTTONS COMPONENT
// Glassmorphism export options with colorful glass-inner cards, dual-theme
// ═══════════════════════════════════════════════════════════════════════════════

import { Download, FileText, Table, FileSpreadsheet } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { toast } from '@/components/molecules/Toast';
import { cn } from '@/utils/cn';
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
    iconColor: 'text-orange-600 dark:text-orange-400',
    iconBg: 'bg-linear-to-br from-orange-100 to-orange-50 dark:from-orange-500/20 dark:to-orange-400/10 border border-orange-200/50 dark:border-orange-500/20',
    cardBg: 'bg-orange-50/40! dark:bg-orange-500/8! border-orange-200/40! dark:border-orange-500/15! hover:bg-orange-50/60! dark:hover:bg-orange-500/12!',
  },
  {
    format: 'excel' as ExportFormat,
    label: 'Excel',
    icon: Table,
    description: 'Tablo formatı',
    iconColor: 'text-emerald-600 dark:text-emerald-400',
    iconBg: 'bg-linear-to-br from-emerald-100 to-emerald-50 dark:from-emerald-500/20 dark:to-emerald-400/10 border border-emerald-200/50 dark:border-emerald-500/20',
    cardBg: 'bg-emerald-50/40! dark:bg-emerald-500/8! border-emerald-200/40! dark:border-emerald-500/15! hover:bg-emerald-50/60! dark:hover:bg-emerald-500/12!',
  },
  {
    format: 'csv' as ExportFormat,
    label: 'CSV',
    icon: FileSpreadsheet,
    description: 'Ham veri',
    iconColor: 'text-mtu-navy-600 dark:text-mtu-navy-400',
    iconBg: 'bg-linear-to-br from-mtu-navy-100 to-mtu-navy-50 dark:from-mtu-navy-500/20 dark:to-mtu-navy-400/10 border border-mtu-navy-200/50 dark:border-mtu-navy-500/20',
    cardBg: 'bg-mtu-navy-50/40! dark:bg-mtu-navy-500/8! border-mtu-navy-200/40! dark:border-mtu-navy-500/15! hover:bg-mtu-navy-50/60! dark:hover:bg-mtu-navy-500/12!',
  },
];

export default function ExportButtons({ onExport, isLoading }: ExportButtonsProps) {
  const handleExport = (format: ExportFormat) => {
    toast.success(`${format.toUpperCase()} raporu hazırlanıyor...`);
    onExport(format);
  };

  return (
    <GlassCard variant="light" padding="md">
      <div className="flex items-center gap-3 mb-4">
        <div className="p-2 rounded-lg bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20">
          <Download className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
        </div>
        <div>
          <h3 className="text-mtu-navy-900 dark:text-white font-semibold">Rapor İndir</h3>
          <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">Farklı formatlarda dışa aktar</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {exportOptions.map((option) => {
          const Icon = option.icon;
          return (
            <button
              key={option.format}
              type="button"
              onClick={() => handleExport(option.format)}
              disabled={isLoading}
              className={cn(
                'flex flex-col items-center gap-2.5 py-4 px-3 rounded-xl transition-all duration-200',
                'glass-inner cursor-pointer',
                option.cardBg,
                'hover:shadow-md hover:-translate-y-0.5',
                isLoading && 'opacity-50 cursor-not-allowed'
              )}
            >
              <div className={cn('p-2 rounded-lg', option.iconBg)}>
                <Icon className={cn('w-5 h-5', option.iconColor)} />
              </div>
              <span className="text-sm text-mtu-navy-900 dark:text-white font-semibold">{option.label}</span>
              <span className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{option.description}</span>
            </button>
          );
        })}
      </div>
    </GlassCard>
  );
}
