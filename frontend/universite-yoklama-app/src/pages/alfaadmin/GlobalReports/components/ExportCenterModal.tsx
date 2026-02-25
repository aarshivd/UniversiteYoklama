'use client';

// ═══════════════════════════════════════════════════════════════════════════════
// EXPORT CENTER MODAL — Premium PDF/Excel export for university reports
// Tam Rapor support · Proper Excel number formatting · Colorful format selection
// ═══════════════════════════════════════════════════════════════════════════════

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Download,
  FileSpreadsheet,
  FileText,
  Check,
  Loader2,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Checkbox } from '@/components/atoms/Checkbox';
import { toast } from '@/components/molecules/Toast';
import { exportDashboardSummaryPDF, exportGlobalCompletePDF } from '@/utils/pdfExport';
import type { FacultyAttendanceSummary, FacultyCourseAttendance } from '@/types/admin.types';
import type { StudentAtRiskDetail } from '@/types/report.types';
import type { AttendanceSummaryStats, GlobalExportConfig } from '../types';
import { GLOBAL_EXPORT_FORMATS, GLOBAL_REPORT_TYPES } from '../types';

interface ExportCenterModalProps {
  isOpen: boolean;
  onClose: () => void;
  summaryStats: AttendanceSummaryStats;
  faculties: FacultyAttendanceSummary[];
  coursesReport: FacultyCourseAttendance[];
  studentsAtRisk: StudentAtRiskDetail[];
}

const iconMap = {
  FileSpreadsheet,
  FileText,
};

const formatColors: Record<string, { selected: string; icon: string }> = {
  pdf: {
    selected: 'border-mtu-turquoise-500 bg-mtu-turquoise-500/10',
    icon: 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400',
  },
  excel: {
    selected: 'border-mtu-gold-500 bg-mtu-gold-500/10',
    icon: 'text-mtu-gold-600 dark:text-mtu-gold-400',
  },
};

const reportTypeColors: Record<string, { selected: string; check: string }> = {
  complete: {
    selected: 'border-mtu-turquoise-500 bg-gradient-to-r from-mtu-turquoise-50/50 to-mtu-navy-50/50 dark:from-mtu-turquoise-500/10 dark:to-mtu-navy-500/10',
    check: 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400',
  },
  general: {
    selected: 'border-mtu-turquoise-500 bg-mtu-turquoise-50/50 dark:bg-mtu-turquoise-500/10',
    check: 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400',
  },
  faculties: {
    selected: 'border-mtu-navy-500 bg-mtu-navy-50/50 dark:bg-mtu-navy-500/10',
    check: 'text-mtu-navy-600 dark:text-mtu-navy-400',
  },
  courses: {
    selected: 'border-mtu-gold-500 bg-mtu-gold-50/50 dark:bg-mtu-gold-500/10',
    check: 'text-mtu-gold-600 dark:text-mtu-gold-400',
  },
  risk: {
    selected: 'border-mtu-orange-500 bg-mtu-orange-50/50 dark:bg-mtu-orange-500/10',
    check: 'text-mtu-orange-600 dark:text-mtu-orange-400',
  },
};

// ── Excel helper: sayısal hücreleri düzgün formatlama ──────────────────────
function applyNumberFormats(ws: XLSX.WorkSheet, data: (string | number)[][], percentCols: number[]): void {
  for (let r = 1; r < data.length; r++) {
    for (let c = 0; c < data[r].length; c++) {
      const addr = XLSX.utils.encode_cell({ r, c });
      const cell = ws[addr];
      if (!cell) continue;

      const val = data[r][c];
      if (typeof val === 'number') {
        cell.t = 'n';
        cell.v = val;
        if (percentCols.includes(c)) {
          cell.z = '0.0"%"';
        }
      }
    }
  }
}

// ── Excel helper: auto column widths ───────────────────────────────────────
function autoColWidths(ws: XLSX.WorkSheet, data: (string | number)[][]): void {
  ws['!cols'] = data[0].map((_, i) => ({
    wch: Math.max(...data.map(row => String(row[i] ?? '').length), 10) + 2,
  }));
}

export default function ExportCenterModal({
  isOpen,
  onClose,
  summaryStats,
  faculties,
  coursesReport,
  studentsAtRisk,
}: ExportCenterModalProps) {
  const [config, setConfig] = useState<GlobalExportConfig>({
    format: 'pdf',
    reportType: 'complete',
    includeCharts: true,
  });
  const [isExporting, setIsExporting] = useState(false);

  const dateStr = new Date().toLocaleDateString('tr-TR').replace(/\./g, '-');

  // ── PDF Export ──────────────────────────────────────────────────────────
  const exportToPDF = async (): Promise<void> => {
    const reportType = GLOBAL_REPORT_TYPES.find(r => r.value === config.reportType);

    if (config.reportType === 'complete') {
      await exportGlobalCompletePDF({
        summaryStats,
        faculties,
        coursesReport,
        studentsAtRisk,
      });
    } else if (config.reportType === 'general') {
      await exportDashboardSummaryPDF({
        title: 'Üniversite Yoklama Raporu',
        subtitle: reportType?.description,
        generatedBy: 'Rektör',
        stats: [
          { label: 'Toplam Oturum', value: summaryStats.totalSessions },
          { label: 'Yoklama Kaydı', value: summaryStats.totalAttendanceRecords },
          { label: 'Katılım Oranı', value: `%${summaryStats.overallAttendanceRate.toFixed(1)}` },
          { label: 'Riskli Öğrenci', value: summaryStats.totalStudentsAtRisk },
          { label: 'Aktif Ders', value: summaryStats.totalCourses },
          { label: 'Fakülte Sayısı', value: summaryStats.totalFaculties },
        ],
        courses: coursesReport.slice(0, 20).map(c => ({
          courseName: c.courseName,
          courseCode: c.courseCode,
          attendanceRate: c.attendanceRate,
          totalStudents: c.studentCount,
        })),
      });
    } else if (config.reportType === 'faculties') {
      await exportDashboardSummaryPDF({
        title: 'Fakülte Katılım Raporu',
        subtitle: `${faculties.length} fakülte`,
        generatedBy: 'Rektör',
        stats: faculties.map(f => ({
          label: f.facultyName,
          value: `%${f.attendanceRate.toFixed(1)}`,
        })),
      });
    } else if (config.reportType === 'courses') {
      await exportDashboardSummaryPDF({
        title: 'Ders Katılım Raporu',
        subtitle: `${coursesReport.length} ders`,
        generatedBy: 'Rektör',
        stats: [
          { label: 'Toplam Ders', value: coursesReport.length },
          { label: 'Katılım Oranı', value: `%${summaryStats.overallAttendanceRate.toFixed(1)}` },
        ],
        courses: coursesReport.map(c => ({
          courseName: c.courseName,
          courseCode: c.courseCode,
          attendanceRate: c.attendanceRate,
          totalStudents: c.studentCount,
        })),
      });
    } else if (config.reportType === 'risk') {
      await exportDashboardSummaryPDF({
        title: 'Fakülte Risk Özeti',
        subtitle: `${studentsAtRisk.length} riskli öğrenci`,
        generatedBy: 'Rektör',
        stats: faculties.map(f => ({
          label: f.facultyName,
          value: `${f.studentsAtRisk} riskli / ${f.studentCount} öğrenci`,
        })),
      });
    }
  };

  // ── Excel Export (gerçek .xlsx — sayılar düzgün hizalanmış) ─────────────
  const exportToExcel = (): void => {
    if (config.reportType === 'complete') {
      // Multi-sheet tam rapor
      const wb = XLSX.utils.book_new();

      // Sheet 1: Özet
      const ozetData: (string | number)[][] = [
        ['İstatistik', 'Değer'],
        ['Toplam Oturum', summaryStats.totalSessions],
        ['Yoklama Kaydı', summaryStats.totalAttendanceRecords],
        ['Katılım Oranı (%)', summaryStats.overallAttendanceRate],
        ['Riskli Öğrenci', summaryStats.totalStudentsAtRisk],
        ['Aktif Ders', summaryStats.totalCourses],
        ['Fakülte Sayısı', summaryStats.totalFaculties],
      ];
      const ws1 = XLSX.utils.aoa_to_sheet(ozetData);
      applyNumberFormats(ws1, ozetData, []);
      autoColWidths(ws1, ozetData);
      XLSX.utils.book_append_sheet(wb, ws1, 'Özet');

      // Sheet 2: Fakülteler
      const fakData: (string | number)[][] = [
        ['Fakülte', 'Bölüm', 'Ders', 'Oturum', 'Öğrenci', 'Katılım (%)', 'Riskli'],
        ...faculties.map(f => [
          f.facultyName, f.departmentCount, f.courseCount,
          f.totalSessions, f.studentCount, f.attendanceRate, f.studentsAtRisk,
        ] as (string | number)[]),
      ];
      const ws2 = XLSX.utils.aoa_to_sheet(fakData);
      applyNumberFormats(ws2, fakData, [5]); // Katılım (%) col index 5
      autoColWidths(ws2, fakData);
      XLSX.utils.book_append_sheet(wb, ws2, 'Fakülteler');

      // Sheet 3: Dersler
      const dersData: (string | number)[][] = [
        ['Ders Kodu', 'Ders Adı', 'Öğretmen', 'Bölüm', 'Oturum', 'Öğrenci', 'Katılım (%)', 'Riskli'],
        ...coursesReport.map(c => [
          c.courseCode, c.courseName, c.teacherName,
          c.departmentName, c.totalSessions, c.studentCount,
          c.attendanceRate, c.studentsAtRisk,
        ] as (string | number)[]),
      ];
      const ws3 = XLSX.utils.aoa_to_sheet(dersData);
      applyNumberFormats(ws3, dersData, [6]); // Katılım (%) col index 6
      autoColWidths(ws3, dersData);
      XLSX.utils.book_append_sheet(wb, ws3, 'Dersler');

      // Sheet 4: Risk
      const riskData: (string | number)[][] = [
        ['Fakülte', 'Riskli Öğrenci', 'Toplam Öğrenci', 'Risk Oranı (%)'],
        ...faculties.map(f => [
          f.facultyName, f.studentsAtRisk, f.studentCount,
          f.studentCount > 0 ? parseFloat(((f.studentsAtRisk / f.studentCount) * 100).toFixed(1)) : 0,
        ] as (string | number)[]),
      ];
      const ws4 = XLSX.utils.aoa_to_sheet(riskData);
      applyNumberFormats(ws4, riskData, [3]); // Risk Oranı (%) col index 3
      autoColWidths(ws4, riskData);
      XLSX.utils.book_append_sheet(wb, ws4, 'Risk Analizi');

      XLSX.writeFile(wb, `MTU_Tam_Rapor_${dateStr}.xlsx`);
      return;
    }

    // Tekil rapor türleri
    let worksheetData: (string | number)[][] = [];
    let fileName = '';
    let percentCols: number[] = [];

    if (config.reportType === 'general') {
      worksheetData = [
        ['İstatistik', 'Değer'],
        ['Toplam Oturum', summaryStats.totalSessions],
        ['Yoklama Kaydı', summaryStats.totalAttendanceRecords],
        ['Katılım Oranı (%)', summaryStats.overallAttendanceRate],
        ['Riskli Öğrenci', summaryStats.totalStudentsAtRisk],
        ['Aktif Ders', summaryStats.totalCourses],
        ['Fakülte Sayısı', summaryStats.totalFaculties],
      ];
      fileName = `Universite_Ozet_${dateStr}.xlsx`;
    } else if (config.reportType === 'faculties') {
      worksheetData = [
        ['Fakülte', 'Bölüm', 'Ders', 'Oturum', 'Öğrenci', 'Katılım (%)', 'Riskli'],
        ...faculties.map(f => [
          f.facultyName, f.departmentCount, f.courseCount,
          f.totalSessions, f.studentCount, f.attendanceRate, f.studentsAtRisk,
        ] as (string | number)[]),
      ];
      percentCols = [5];
      fileName = `Fakulte_Raporu_${dateStr}.xlsx`;
    } else if (config.reportType === 'courses') {
      worksheetData = [
        ['Ders Kodu', 'Ders Adı', 'Öğretmen', 'Bölüm', 'Oturum', 'Öğrenci', 'Katılım (%)', 'Riskli'],
        ...coursesReport.map(c => [
          c.courseCode, c.courseName, c.teacherName,
          c.departmentName, c.totalSessions, c.studentCount,
          c.attendanceRate, c.studentsAtRisk,
        ] as (string | number)[]),
      ];
      percentCols = [6];
      fileName = `Ders_Raporu_${dateStr}.xlsx`;
    } else if (config.reportType === 'risk') {
      worksheetData = [
        ['Fakülte', 'Riskli Öğrenci', 'Toplam Öğrenci', 'Risk Oranı (%)'],
        ...faculties.map(f => [
          f.facultyName, f.studentsAtRisk, f.studentCount,
          f.studentCount > 0 ? parseFloat(((f.studentsAtRisk / f.studentCount) * 100).toFixed(1)) : 0,
        ] as (string | number)[]),
      ];
      percentCols = [3];
      fileName = `Fakulte_Risk_Ozeti_${dateStr}.xlsx`;
    }

    if (worksheetData.length > 0 && fileName) {
      const ws = XLSX.utils.aoa_to_sheet(worksheetData);
      applyNumberFormats(ws, worksheetData, percentCols);
      autoColWidths(ws, worksheetData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Rapor');
      XLSX.writeFile(wb, fileName);
    }
  };

  const handleExport = async () => {
    setIsExporting(true);
    try {
      switch (config.format) {
        case 'pdf':
          await exportToPDF();
          break;
        case 'excel':
          exportToExcel();
          break;
      }
      const reportName = GLOBAL_REPORT_TYPES.find(r => r.value === config.reportType)?.label || 'Rapor';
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
          className="w-full max-w-lg max-h-[90vh] overflow-y-auto"
          onClick={(e) => e.stopPropagation()}
        >
          <GlassCard variant="strong" padding="lg">
            {/* Header */}
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 rounded-lg bg-gradient-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20">
                <Download className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-mtu-navy-900 dark:text-white">Rapor İndir</h2>
                <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">Yoklama verilerini dışa aktar</p>
              </div>
            </div>

            {/* Format Selection — Colorful */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-mtu-navy-700 dark:text-mtu-gray-300 mb-3">Format</label>
              <div className="grid grid-cols-2 gap-3">
                {GLOBAL_EXPORT_FORMATS.map((format) => {
                  const Icon = iconMap[format.icon as keyof typeof iconMap];
                  const isSelected = config.format === format.value;
                  const colors = formatColors[format.value] || formatColors.pdf;
                  return (
                    <button
                      key={format.value}
                      onClick={() => setConfig({ ...config, format: format.value as GlobalExportConfig['format'] })}
                      className={`p-4 rounded-xl border-2 transition-all ${
                        isSelected
                          ? colors.selected
                          : 'border-mtu-navy-100/50 dark:border-white/10 bg-mtu-navy-50/30 dark:bg-white/5 hover:border-mtu-navy-200 dark:hover:border-white/20'
                      }`}
                    >
                      <Icon
                        className={`w-6 h-6 mx-auto mb-2 ${
                          isSelected ? colors.icon : 'text-mtu-gray-500 dark:text-mtu-gray-400'
                        }`}
                      />
                      <p
                        className={`text-sm font-medium ${
                          isSelected ? 'text-mtu-navy-900 dark:text-white' : 'text-mtu-gray-500 dark:text-mtu-gray-400'
                        }`}
                      >
                        {format.label.split(' ')[0]}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Report Type Selection — Colorful */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-mtu-navy-700 dark:text-mtu-gray-300 mb-3">Rapor Türü</label>
              <div className="space-y-2">
                {GLOBAL_REPORT_TYPES.map((type) => {
                  const isSelected = config.reportType === type.value;
                  const colors = reportTypeColors[type.value] || reportTypeColors.general;
                  return (
                    <button
                      key={type.value}
                      onClick={() => setConfig({ ...config, reportType: type.value as GlobalExportConfig['reportType'] })}
                      className={`w-full p-3 rounded-xl border-2 text-left transition-all flex items-center justify-between ${
                        isSelected
                          ? colors.selected
                          : 'border-mtu-navy-100/50 dark:border-white/10 bg-mtu-navy-50/30 dark:bg-white/5 hover:border-mtu-navy-200 dark:hover:border-white/20'
                      }`}
                    >
                      <div>
                        <p
                          className={`font-medium ${
                            isSelected ? 'text-mtu-navy-900 dark:text-white' : 'text-mtu-gray-600 dark:text-mtu-gray-300'
                          }`}
                        >
                          {type.label}
                        </p>
                        <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{type.description}</p>
                      </div>
                      {isSelected && (
                        <Check className={`w-5 h-5 flex-shrink-0 ${colors.check}`} />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Include Charts (PDF only) */}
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
              <Button variant="secondary" onClick={handleExport} disabled={isExporting}>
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
