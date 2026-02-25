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
} from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { DateRangePicker } from '@/components/atoms/DatePicker';
import { Checkbox } from '@/components/atoms/Checkbox';
import { toast } from '@/components/molecules/Toast';
import { exportDashboardSummaryPDF } from '@/utils/pdfExport';
import { downloadFile } from '@/utils/formatters';
import type { AdminCourseOverview, StudentAtRiskDetail } from '@/types/report.types';
import type { ExportConfig } from '../types';
import { EXPORT_FORMATS, REPORT_TYPES } from '../types';

interface ReportSummary {
  totalCourses: number;
  totalStudents: number;
  totalTeachers: number;
  totalSessions: number;
  attendanceRate: number;
  studentsAtRisk: number;
  pendingExcuses: number;
  departmentName: string;
  facultyName: string;
}

interface ExportCenterProps {
  isOpen: boolean;
  onClose: () => void;
  summary?: ReportSummary;
  coursesOverview?: AdminCourseOverview[];
  studentsAtRisk?: StudentAtRiskDetail[];
}

const iconMap = {
  FileSpreadsheet,
  FileText,
  FileCode,
};

export default function ExportCenter({
  isOpen,
  onClose,
  summary,
  coursesOverview = [],
  studentsAtRisk = [],
}: ExportCenterProps) {
  const [config, setConfig] = useState<ExportConfig>({
    format: 'excel',
    reportType: 'general',
    dateRange: {},
    includeCharts: true,
  });
  const [isExporting, setIsExporting] = useState(false);

  /**
   * Export to PDF using pdfExport utilities
   */
  const exportToPDF = async (): Promise<void> => {
    if (!summary) {
      toast.error('Rapor verisi bulunamadı');
      return;
    }

    const reportType = REPORT_TYPES.find(r => r.value === config.reportType);

    await exportDashboardSummaryPDF({
      title: reportType?.label || 'Yoklama Raporu',
      subtitle: summary.departmentName || summary.facultyName,
      generatedBy: 'Admin',
      stats: [
        { label: 'Toplam Ders', value: summary.totalCourses },
        { label: 'Toplam Öğrenci', value: summary.totalStudents },
        { label: 'Toplam Öğretmen', value: summary.totalTeachers },
        { label: 'Toplam Oturum', value: summary.totalSessions },
        { label: 'Katılım Oranı', value: `%${summary.attendanceRate.toFixed(1)}` },
        { label: 'Riskli Öğrenci', value: summary.studentsAtRisk },
        { label: 'Bekleyen Mazeret', value: summary.pendingExcuses },
      ],
      courses: coursesOverview.map(c => ({
        courseName: c.courseName,
        courseCode: c.courseCode,
        attendanceRate: c.attendanceRate,
        totalStudents: c.enrolledStudentsCount,
      })),
    });
  };

  /**
   * Export to CSV format
   */
  const exportToCSV = (): void => {
    let csvContent = '';
    const dateStr = new Date().toLocaleDateString('tr-TR').replace(/\./g, '-');

    if (config.reportType === 'courses' || config.reportType === 'general') {
      // Course-based CSV
      const headers = ['Ders Kodu', 'Ders Adı', 'Öğretmen', 'Öğrenci Sayısı', 'Oturum Sayısı', 'Katılım Oranı', 'Riskli Öğrenci'];
      const rows = coursesOverview.map(c => [
        c.courseCode,
        c.courseName,
        c.teacherName,
        c.enrolledStudentsCount.toString(),
        c.totalSessionsCount.toString(),
        `${c.attendanceRate.toFixed(1)}%`,
        c.studentsAtRisk.toString(),
      ]);

      csvContent = [
        headers.join(','),
        ...rows.map(r => r.map(cell => `"${cell}"`).join(',')),
      ].join('\n');

      downloadFile(csvContent, `Ders_Raporu_${dateStr}.csv`, 'text/csv;charset=utf-8');
    } else if (config.reportType === 'risk' || config.reportType === 'students') {
      // Risk students CSV
      const headers = ['Öğrenci No', 'Ad Soyad', 'Bölüm', 'Ders Kodu', 'Ders Adı', 'Katılım Oranı', 'Risk Seviyesi'];
      const rows = studentsAtRisk.map(s => [
        s.studentNumber,
        s.studentName,
        s.departmentName,
        s.courseCode,
        s.courseName,
        `${s.attendanceRate.toFixed(1)}%`,
        s.riskLevel,
      ]);

      csvContent = [
        headers.join(','),
        ...rows.map(r => r.map(cell => `"${cell}"`).join(',')),
      ].join('\n');

      downloadFile(csvContent, `Riskli_Ogrenciler_${dateStr}.csv`, 'text/csv;charset=utf-8');
    } else {
      // General summary CSV
      csvContent = [
        'İstatistik,Değer',
        `"Toplam Ders",${summary?.totalCourses || 0}`,
        `"Toplam Öğrenci",${summary?.totalStudents || 0}`,
        `"Toplam Öğretmen",${summary?.totalTeachers || 0}`,
        `"Toplam Oturum",${summary?.totalSessions || 0}`,
        `"Katılım Oranı",${summary?.attendanceRate.toFixed(1) || 0}%`,
        `"Riskli Öğrenci",${summary?.studentsAtRisk || 0}`,
        `"Bekleyen Mazeret",${summary?.pendingExcuses || 0}`,
      ].join('\n');

      downloadFile(csvContent, `Ozet_Rapor_${dateStr}.csv`, 'text/csv;charset=utf-8');
    }
  };

  /**
   * Export to Excel (XLSX) format - simplified version using CSV
   * Note: For true XLSX support, use a library like xlsx or exceljs
   */
  const exportToExcel = (): void => {
    // For now, export as CSV which Excel can open
    exportToCSV();
  };

  const handleExport = async () => {
    setIsExporting(true);

    try {
      switch (config.format) {
        case 'pdf':
          await exportToPDF();
          break;
        case 'csv':
          exportToCSV();
          break;
        case 'excel':
          exportToExcel();
          break;
      }

      const reportName = REPORT_TYPES.find(r => r.value === config.reportType)?.label || 'Rapor';
      toast.success(`${reportName} başarıyla indirildi`);
      onClose();
    } catch (error) {
      console.error('Export error:', error);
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
          <GlassCard variant="strong" padding="lg">
            {/* Header */}
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 rounded-lg bg-mtu-turquoise-500/20">
                <Download className="w-5 h-5 text-mtu-turquoise-400" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-mtu-navy-900 dark:text-white">Dışa Aktar</h2>
                <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">Raporu indirin</p>
              </div>
            </div>

            {/* Format Selection */}
            <div className="mb-6">
              <label className="block text-sm text-mtu-gray-500 dark:text-mtu-gray-400 mb-3">Format</label>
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
                          : 'border-mtu-navy-100/50 dark:border-white/10 bg-mtu-navy-50/50 dark:bg-white/5 hover:border-mtu-navy-200 dark:hover:border-white/20'
                      }`}
                    >
                      <Icon
                        className={`w-6 h-6 mx-auto mb-2 ${
                          config.format === format.value ? 'text-mtu-turquoise-400' : 'text-mtu-gray-500 dark:text-mtu-gray-400'
                        }`}
                      />
                      <p
                        className={`text-sm font-medium ${
                          config.format === format.value ? 'text-mtu-navy-900 dark:text-white' : 'text-mtu-gray-500 dark:text-mtu-gray-400'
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
              <label className="block text-sm text-mtu-gray-500 dark:text-mtu-gray-400 mb-3">Rapor Türü</label>
              <div className="space-y-2">
                {REPORT_TYPES.map((type) => (
                  <button
                    key={type.value}
                    onClick={() => setConfig({ ...config, reportType: type.value as ExportConfig['reportType'] })}
                    className={`w-full p-3 rounded-lg border text-left transition-all flex items-center justify-between ${
                      config.reportType === type.value
                        ? 'border-mtu-turquoise-500 bg-mtu-turquoise-500/10'
                        : 'border-mtu-navy-100/50 dark:border-white/10 bg-mtu-navy-50/50 dark:bg-white/5 hover:border-mtu-navy-200 dark:hover:border-white/20'
                    }`}
                  >
                    <div>
                      <p
                        className={`font-medium ${
                          config.reportType === type.value ? 'text-mtu-navy-900 dark:text-white' : 'text-mtu-gray-600 dark:text-mtu-gray-300'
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
              <DateRangePicker
                startDate={config.dateRange.startDate ? new Date(config.dateRange.startDate + 'T00:00:00') : undefined}
                endDate={config.dateRange.endDate ? new Date(config.dateRange.endDate + 'T00:00:00') : undefined}
                onChange={(range) =>
                  setConfig({
                    ...config,
                    dateRange: {
                      startDate: range.start
                        ? `${range.start.getFullYear()}-${String(range.start.getMonth() + 1).padStart(2, '0')}-${String(range.start.getDate()).padStart(2, '0')}`
                        : undefined,
                      endDate: range.end
                        ? `${range.end.getFullYear()}-${String(range.end.getMonth() + 1).padStart(2, '0')}-${String(range.end.getDate()).padStart(2, '0')}`
                        : undefined,
                    },
                  })
                }
                label="Tarih Aralığı (Opsiyonel)"
                variant="glass"
                placeholder={{ start: 'Başlangıç tarihi', end: 'Bitiş tarihi' }}
              />
            </div>

            {/* Include Charts Option */}
            {config.format === 'pdf' && (
              <div className="mb-6">
                <Checkbox
                  checked={config.includeCharts}
                  onChange={(e) => setConfig({ ...config, includeCharts: e.target.checked })}
                  label="Grafikleri dahil et"
                  variant="glass"
                  size="md"
                />
              </div>
            )}

            {/* Actions */}
            <div className="flex justify-end gap-3 pt-4 border-t border-mtu-navy-100/50 dark:border-white/10">
              <Button variant="ghost" onClick={onClose} disabled={isExporting}>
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
