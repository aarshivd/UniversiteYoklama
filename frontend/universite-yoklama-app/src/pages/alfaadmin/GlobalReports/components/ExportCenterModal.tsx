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
import * as XLSX from 'xlsx-js-style';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Checkbox } from '@/components/atoms/Checkbox';
import { toast } from '@/components/molecules/Toast';
import {
  exportGlobalCompletePDF,
  exportGlobalGeneralPDF,
  exportGlobalFacultyPDF,
  exportGlobalCoursePDF,
  exportGlobalRiskPDF,
} from '@/utils/pdfExport';
import {
  createStyledSheet,
  safeFacultyName,
  translateRiskLevel,
  translateSessionType,
} from '@/utils/excelExport';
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
  
    if (config.reportType === 'complete') {
      await exportGlobalCompletePDF({ summaryStats, faculties, coursesReport, studentsAtRisk });
    } else if (config.reportType === 'general') {
      await exportGlobalGeneralPDF({ summaryStats, faculties, coursesReport });
    } else if (config.reportType === 'faculties') {
      await exportGlobalFacultyPDF({ faculties });
    } else if (config.reportType === 'courses') {
      await exportGlobalCoursePDF({ summaryStats, coursesReport });
    } else if (config.reportType === 'risk') {
      await exportGlobalRiskPDF({ faculties, studentsAtRisk });
    }
  };

  // ── Excel Export (stilli .xlsx) ────────────────────────────────────────
  const exportToExcel = (): void => {
  
    const wb = XLSX.utils.book_new();

    if (config.reportType === 'complete') {
      // Sheet 1: Tam Rapor Özeti — KPI + Fakülte Tablosu
      const ozetHeaders = ['#', 'Fakülte', 'Dekan', 'Bölüm', 'Ders', 'Öğretmen', 'Öğrenci', 'Oturum', 'Katılım (%)', 'Riskli', 'Dersten Kaldı', 'Devam Eden'];
      const ozetRows = faculties.map((f, i) => [
        i + 1, safeFacultyName(f), f.deanName || '-', f.departmentCount,
        f.courseCount, f.teacherCount, f.studentCount, f.totalSessions,
        f.attendanceRate, f.studentsAtRisk, f.studentsExceeded, f.studentsContinuing,
      ] as (string | number)[]);

      // Build custom worksheet with KPI summary rows
      const ozetWs = createStyledSheet({
        title: 'Üniversite Yoklama — Tam Rapor Özeti',
        subtitle: `${summaryStats.totalFaculties} Fakülte · ${summaryStats.totalCourses} Ders · ${summaryStats.totalSessions} Oturum`,
        headers: ozetHeaders,
        data: ozetRows,
        percentCols: [8],
        attendanceCol: 8,
        riskCols: [9, 10],
      });

      // Insert KPI summary rows after subtitle, before the table
      // Find current range and shift data down by 4 rows (2 KPI rows + 1 empty)
      const range = XLSX.utils.decode_range(ozetWs['!ref'] || 'A1');
      const shiftRows = 4;
      // Shift all existing cells down
      for (let r = range.e.r; r >= 0; r--) {
        for (let c = 0; c <= range.e.c; c++) {
          const oldAddr = XLSX.utils.encode_cell({ r, c });
          const newAddr = XLSX.utils.encode_cell({ r: r + shiftRows, c });
          if (ozetWs[oldAddr]) {
            ozetWs[newAddr] = ozetWs[oldAddr];
            delete ozetWs[oldAddr];
          }
        }
      }
      // Shift merges
      if (ozetWs['!merges']) {
        ozetWs['!merges'] = ozetWs['!merges'].map(m => ({
          s: { r: m.s.r + shiftRows, c: m.s.c },
          e: { r: m.e.r + shiftRows, c: m.e.c },
        }));
      }
      // Shift row heights
      if (ozetWs['!rows']) {
        const newRows: any[] = [];
        ozetWs['!rows'].forEach((row: any, i: number) => {
  
          if (row) newRows[i + shiftRows] = row;
        });
        ozetWs['!rows'] = newRows;
      }

      // KPI labels (row 2, after title+subtitle)
      const kpiLabels = ['Toplam Oturum', 'Yoklama Kaydı', 'Genel Katılım', 'Riskli Öğrenci', 'Aktif Ders', 'Fakülte Sayısı'];
      const kpiValues = [
        summaryStats.totalSessions,
        summaryStats.totalAttendanceRecords,
        `%${(summaryStats.overallAttendanceRate ?? 0).toFixed(1)}`,
        summaryStats.totalStudentsAtRisk,
        summaryStats.totalCourses,
        summaryStats.totalFaculties,
      ];
      const kpiLabelStyle = {
        font: { bold: true, color: { rgb: 'FFFFFF' }, sz: 9, name: 'Calibri' },
        fill: { fgColor: { rgb: '262F59' } },
        alignment: { horizontal: 'center' as const, vertical: 'center' as const },
        border: {
          top: { style: 'thin' as const, color: { rgb: 'C8C8C8' } },
          bottom: { style: 'thin' as const, color: { rgb: 'C8C8C8' } },
          left: { style: 'thin' as const, color: { rgb: 'C8C8C8' } },
          right: { style: 'thin' as const, color: { rgb: 'C8C8C8' } },
        },
      };
      const kpiValueStyle = {
        font: { bold: true, color: { rgb: '12A7CD' }, sz: 12, name: 'Calibri' },
        fill: { fgColor: { rgb: 'E8F7FB' } },
        alignment: { horizontal: 'center' as const, vertical: 'center' as const },
        border: {
          top: { style: 'thin' as const, color: { rgb: 'C8C8C8' } },
          bottom: { style: 'medium' as const, color: { rgb: 'B99C71' } },
          left: { style: 'thin' as const, color: { rgb: 'C8C8C8' } },
          right: { style: 'thin' as const, color: { rgb: 'C8C8C8' } },
        },
      };
      const kpiRow = 2; // After title (row 0) and subtitle (row 1)
      for (let c = 0; c < kpiLabels.length; c++) {
        // Label row
        ozetWs[XLSX.utils.encode_cell({ r: kpiRow, c: c * 2 })] = { v: kpiLabels[c], t: 's', s: kpiLabelStyle };
        if (c * 2 + 1 <= range.e.c) {
          ozetWs[XLSX.utils.encode_cell({ r: kpiRow, c: c * 2 + 1 })] = { v: '', t: 's', s: kpiLabelStyle };
        }
        // Value row
        const val = kpiValues[c];
        ozetWs[XLSX.utils.encode_cell({ r: kpiRow + 1, c: c * 2 })] = {
          v: val, t: typeof val === 'number' ? 'n' : 's', s: kpiValueStyle,
        };
        if (c * 2 + 1 <= range.e.c) {
          ozetWs[XLSX.utils.encode_cell({ r: kpiRow + 1, c: c * 2 + 1 })] = { v: '', t: 's', s: kpiValueStyle };
        }
        // Merge label cells
        if (!ozetWs['!merges']) ozetWs['!merges'] = [];
        if (c * 2 + 1 <= range.e.c) {
          ozetWs['!merges'].push({ s: { r: kpiRow, c: c * 2 }, e: { r: kpiRow, c: c * 2 + 1 } });
          ozetWs['!merges'].push({ s: { r: kpiRow + 1, c: c * 2 }, e: { r: kpiRow + 1, c: c * 2 + 1 } });
        }
      }
      // Row heights for KPI rows
      if (!ozetWs['!rows']) ozetWs['!rows'] = [];
      ozetWs['!rows'][kpiRow] = { hpt: 20 };
      ozetWs['!rows'][kpiRow + 1] = { hpt: 26 };

      // Update range
      ozetWs['!ref'] = XLSX.utils.encode_range({
        s: { r: 0, c: 0 },
        e: { r: range.e.r + shiftRows, c: range.e.c },
      });

      XLSX.utils.book_append_sheet(wb, ozetWs, 'Özet');

      // Sheet 2: Fakülteler
      const fakHeaders = ['#', 'Fakülte', 'Kod', 'Dekan', 'Bölüm', 'Ders', 'Öğretmen', 'Öğrenci', 'Oturum', 'Katılım (%)', 'Riskli', 'Dersten Kaldı', 'Devam Eden'];
      const fakRows = faculties.map((f, i) => [
        i + 1, safeFacultyName(f), f.facultyCode || '-', f.deanName || '-',
        f.departmentCount, f.courseCount, f.teacherCount, f.studentCount,
        f.totalSessions, f.attendanceRate, f.studentsAtRisk, f.studentsExceeded, f.studentsContinuing,
      ] as (string | number)[]);
      XLSX.utils.book_append_sheet(wb, createStyledSheet({
        title: 'Fakülte Raporu',
        headers: fakHeaders,
        data: fakRows,
        percentCols: [9],
        attendanceCol: 9,
        riskCols: [10, 11],
      }), 'Fakülteler');

      // Sheet 3: Dersler
      const dersHeaders = ['#', 'Ders Kodu', 'Ders Adı', 'Tür', 'Öğretmen', 'Bölüm', 'Öğrenci', 'Oturum', 'Katılım (%)', 'Riskli', 'Son Oturum'];
      const dersRows = coursesReport.map((c, i) => [
        i + 1, c.courseCode, c.courseName, translateSessionType(c.courseType),
        c.teacherName, c.departmentName, c.studentCount, c.totalSessions,
        c.attendanceRate, c.studentsAtRisk,
        c.lastSessionDate ? new Date(c.lastSessionDate).toLocaleDateString('tr-TR') : '-',
      ] as (string | number)[]);
      XLSX.utils.book_append_sheet(wb, createStyledSheet({
        title: 'Ders Katılım Raporu',
        headers: dersHeaders,
        data: dersRows,
        percentCols: [8],
        attendanceCol: 8,
        riskCols: [9],
      }), 'Dersler');

      // Sheet 4: Risk Durumu
      const riskHeaders = ['#', 'Öğrenci No', 'Ad Soyad', 'Bölüm', 'Ders Kodu', 'Ders Adı', 'Oturum Türü', 'Toplam', 'Katıldığı', 'Kalan Hak', 'Katılım (%)', 'Seviye'];
      const riskRows = studentsAtRisk.map((s, i) => [
        i + 1, s.studentNumber, s.studentName, s.departmentName,
        s.courseCode, s.courseName, translateSessionType(s.sessionType),
        s.totalSessions, s.attendedSessions, s.remainingAbsences,
        s.attendanceRate, translateRiskLevel(s.riskLevel),
      ] as (string | number)[]);
      XLSX.utils.book_append_sheet(wb, createStyledSheet({
        title: 'Risk Durumu',
        subtitle: `${studentsAtRisk.length} riskli öğrenci`,
        headers: riskHeaders,
        data: riskRows,
        percentCols: [10],
        attendanceCol: 10,
        riskCols: [9],
      }), 'Risk Durumu');

      XLSX.writeFile(wb, `MTU_Tam_Rapor_${dateStr}.xlsx`);
      return;
    }

    if (config.reportType === 'general') {
      const headers = ['#', 'Fakülte', 'Dekan', 'Bölüm', 'Ders', 'Öğretmen', 'Öğrenci', 'Oturum', 'Katılım (%)', 'Riskli'];
      const rows = faculties.map((f, i) => [
        i + 1, safeFacultyName(f), f.deanName || '-', f.departmentCount,
        f.courseCount, f.teacherCount, f.studentCount, f.totalSessions,
        f.attendanceRate, f.studentsAtRisk,
      ] as (string | number)[]);
      XLSX.utils.book_append_sheet(wb, createStyledSheet({
        title: 'Üniversite Yoklama — Genel Özet',
        subtitle: `${summaryStats.totalFaculties} Fakülte · ${summaryStats.totalCourses} Ders`,
        headers,
        data: rows,
        percentCols: [8],
        attendanceCol: 8,
        riskCols: [9],
      }), 'Genel Özet');
      XLSX.writeFile(wb, `Universite_Ozet_${dateStr}.xlsx`);
    } else if (config.reportType === 'faculties') {
      const headers = ['#', 'Fakülte', 'Kod', 'Dekan', 'Bölüm', 'Ders', 'Öğretmen', 'Öğrenci', 'Oturum', 'Katılım (%)', 'Riskli', 'Dersten Kaldı', 'Devam Eden'];
      const rows = faculties.map((f, i) => [
        i + 1, safeFacultyName(f), f.facultyCode || '-', f.deanName || '-',
        f.departmentCount, f.courseCount, f.teacherCount, f.studentCount,
        f.totalSessions, f.attendanceRate, f.studentsAtRisk, f.studentsExceeded, f.studentsContinuing,
      ] as (string | number)[]);
      XLSX.utils.book_append_sheet(wb, createStyledSheet({
        title: 'Fakülte Katılım Raporu',
        subtitle: `${faculties.length} fakülte`,
        headers,
        data: rows,
        percentCols: [9],
        attendanceCol: 9,
        riskCols: [10, 11],
      }), 'Fakülteler');
      XLSX.writeFile(wb, `Fakulte_Raporu_${dateStr}.xlsx`);
    } else if (config.reportType === 'courses') {
      const headers = ['#', 'Ders Kodu', 'Ders Adı', 'Tür', 'Öğretmen', 'Bölüm', 'Öğrenci', 'Oturum', 'Katılım (%)', 'Riskli', 'Son Oturum'];
      const rows = coursesReport.map((c, i) => [
        i + 1, c.courseCode, c.courseName, translateSessionType(c.courseType),
        c.teacherName, c.departmentName, c.studentCount, c.totalSessions,
        c.attendanceRate, c.studentsAtRisk,
        c.lastSessionDate ? new Date(c.lastSessionDate).toLocaleDateString('tr-TR') : '-',
      ] as (string | number)[]);
      XLSX.utils.book_append_sheet(wb, createStyledSheet({
        title: 'Ders Katılım Raporu',
        subtitle: `${coursesReport.length} ders`,
        headers,
        data: rows,
        percentCols: [8],
        attendanceCol: 8,
        riskCols: [9],
      }), 'Dersler');
      XLSX.writeFile(wb, `Ders_Raporu_${dateStr}.xlsx`);
    } else if (config.reportType === 'risk') {
      // Sheet 1: Fakülte risk özet
      const fakHeaders = ['#', 'Fakülte', 'Dekan', 'Toplam Öğrenci', 'Riskli', 'Dersten Kaldı', 'Devam Eden', 'Risk Oranı (%)'];
      const fakRows = faculties.map((f, i) => [
        i + 1, safeFacultyName(f), f.deanName || '-', f.studentCount,
        f.studentsAtRisk, f.studentsExceeded, f.studentsContinuing,
        f.studentCount > 0 ? parseFloat(((f.studentsAtRisk / f.studentCount) * 100).toFixed(1)) : 0,
      ] as (string | number)[]);
      XLSX.utils.book_append_sheet(wb, createStyledSheet({
        title: 'Fakülte Risk Özeti',
        headers: fakHeaders,
        data: fakRows,
        percentCols: [7],
        riskCols: [4, 5],
      }), 'Fakülte Özet');

      // Sheet 2: Öğrenci detay
      const stuHeaders = ['#', 'Öğrenci No', 'Ad Soyad', 'Bölüm', 'Ders Kodu', 'Ders Adı', 'Oturum Türü', 'Toplam', 'Katıldığı', 'Kalan Hak', 'Katılım (%)', 'Seviye'];
      const stuRows = studentsAtRisk.map((s, i) => [
        i + 1, s.studentNumber, s.studentName, s.departmentName,
        s.courseCode, s.courseName, translateSessionType(s.sessionType),
        s.totalSessions, s.attendedSessions, s.remainingAbsences,
        s.attendanceRate, translateRiskLevel(s.riskLevel),
      ] as (string | number)[]);
      XLSX.utils.book_append_sheet(wb, createStyledSheet({
        title: 'Riskli Öğrenci Detay',
        subtitle: `${studentsAtRisk.length} riskli öğrenci`,
        headers: stuHeaders,
        data: stuRows,
        percentCols: [10],
        attendanceCol: 10,
        riskCols: [9],
      }), 'Öğrenci Detay');

      XLSX.writeFile(wb, `Fakulte_Risk_Ozeti_${dateStr}.xlsx`);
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
                  const colors = (formatColors[format.value] || formatColors.pdf)!;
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
                  const colors = (reportTypeColors[type.value] || reportTypeColors.general)!;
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
