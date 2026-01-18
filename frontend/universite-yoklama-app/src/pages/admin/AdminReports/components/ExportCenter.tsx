'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Download,
  FileSpreadsheet,
  FileText,
  FileCode,
  Check,
  Loader2,
  Calendar,
} from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { toast } from '@/components/molecules/Toast';
import type { ExportConfig } from '../types';
import { EXPORT_FORMATS, REPORT_TYPES } from '../types';

interface ExportCenterProps {
  isOpen: boolean;
  onClose: () => void;
}

const iconMap = {
  FileSpreadsheet,
  FileText,
  FileCode,
};

export default function ExportCenter({ isOpen, onClose }: ExportCenterProps) {
  const [config, setConfig] = useState<ExportConfig>({
    format: 'excel',
    reportType: 'general',
    dateRange: {},
    includeCharts: true,
  });
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async () => {
    setIsExporting(true);

    try {
      // Simulate export process
      await new Promise((resolve) => setTimeout(resolve, 2000));

      toast.success(`${REPORT_TYPES.find(r => r.value === config.reportType)?.label} başarıyla indirildi`);
      onClose();
    } catch {
      toast.error('Dışa aktarma başarısız oldu');
    } finally {
      setIsExporting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          className="w-full max-w-lg"
          onClick={(e) => e.stopPropagation()}
        >
          <GlassCard variant="solid" padding="lg">
            {/* Header */}
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 rounded-lg bg-mtu-turquoise-500/20">
                <Download className="w-5 h-5 text-mtu-turquoise-400" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">Dışa Aktar</h2>
                <p className="text-sm text-mtu-gray-400">Raporu indirin</p>
              </div>
            </div>

            {/* Format Selection */}
            <div className="mb-6">
              <label className="block text-sm text-mtu-gray-400 mb-3">Format</label>
              <div className="grid grid-cols-3 gap-3">
                {EXPORT_FORMATS.map((format) => {
                  const Icon = iconMap[format.icon as keyof typeof iconMap];
                  return (
                    <button
                      key={format.value}
                      onClick={() => setConfig({ ...config, format: format.value as ExportConfig['format'] })}
                      className={`p-4 rounded-xl border transition-all ${
                        config.format === format.value
                          ? 'border-mtu-turquoise-500 bg-mtu-turquoise-500/10'
                          : 'border-white/10 bg-white/5 hover:border-white/20'
                      }`}
                    >
                      <Icon
                        className={`w-6 h-6 mx-auto mb-2 ${
                          config.format === format.value ? 'text-mtu-turquoise-400' : 'text-mtu-gray-400'
                        }`}
                      />
                      <p
                        className={`text-sm font-medium ${
                          config.format === format.value ? 'text-white' : 'text-mtu-gray-400'
                        }`}
                      >
                        {format.label.split(' ')[0]}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Report Type Selection */}
            <div className="mb-6">
              <label className="block text-sm text-mtu-gray-400 mb-3">Rapor Türü</label>
              <div className="space-y-2">
                {REPORT_TYPES.map((type) => (
                  <button
                    key={type.value}
                    onClick={() => setConfig({ ...config, reportType: type.value as ExportConfig['reportType'] })}
                    className={`w-full p-3 rounded-lg border text-left transition-all flex items-center justify-between ${
                      config.reportType === type.value
                        ? 'border-mtu-turquoise-500 bg-mtu-turquoise-500/10'
                        : 'border-white/10 bg-white/5 hover:border-white/20'
                    }`}
                  >
                    <div>
                      <p
                        className={`font-medium ${
                          config.reportType === type.value ? 'text-white' : 'text-mtu-gray-300'
                        }`}
                      >
                        {type.label}
                      </p>
                      <p className="text-xs text-mtu-gray-500">{type.description}</p>
                    </div>
                    {config.reportType === type.value && (
                      <Check className="w-5 h-5 text-mtu-turquoise-400" />
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Date Range */}
            <div className="mb-6">
              <label className="block text-sm text-mtu-gray-400 mb-3">
                <Calendar className="w-4 h-4 inline-block mr-2" />
                Tarih Aralığı (Opsiyonel)
              </label>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-mtu-gray-500 mb-1 block">Başlangıç</label>
                  <Input
                    type="date"
                    value={config.dateRange.startDate || ''}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        dateRange: { ...config.dateRange, startDate: e.target.value || undefined },
                      })
                    }
                  />
                </div>
                <div>
                  <label className="text-xs text-mtu-gray-500 mb-1 block">Bitiş</label>
                  <Input
                    type="date"
                    value={config.dateRange.endDate || ''}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        dateRange: { ...config.dateRange, endDate: e.target.value || undefined },
                      })
                    }
                  />
                </div>
              </div>
            </div>

            {/* Include Charts Option */}
            {config.format === 'pdf' && (
              <div className="mb-6">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.includeCharts}
                    onChange={(e) => setConfig({ ...config, includeCharts: e.target.checked })}
                    className="rounded border-white/20 bg-white/5 text-mtu-turquoise-500 focus:ring-mtu-turquoise-500"
                  />
                  <span className="text-sm text-mtu-gray-300">Grafikleri dahil et</span>
                </label>
              </div>
            )}

            {/* Actions */}
            <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
              <Button variant="outline" onClick={onClose} disabled={isExporting}>
                İptal
              </Button>
              <Button variant="primary" onClick={handleExport} disabled={isExporting}>
                {isExporting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    İndiriliyor...
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4 mr-2" />
                    İndir
                  </>
                )}
              </Button>
            </div>
          </GlassCard>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
