'use client';

// ═══════════════════════════════════════════════════════════════════════════════
// EXPORT CENTER — Admin Rapor Dışa Aktarma (PDF + Excel)
// Gerçek XLSX styled export · 5 farklı rapor türü · Renkli seçim kartları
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
  exportAdminGeneralPDF,
  exportAdminCoursesPDF,
  exportAdminStudentsPDF,
  exportAdminRiskPDF,
  exportAdminSessionsPDF,
} from '@/utils/pdfExport';
import {
  createStyledSheet,
  translateRiskLevel,
  translateSessionType,
} from '@/utils/excelExport';
import { reportsApi } from '@/services/api';
import type { AdminCourseOverview, StudentAtRiskDetail, CourseSessionSummary } from '@/types/report.types';
import type { ExportConfig } from '../types';
import { EXPORT_FORMATS, REPORT_TYPES } from '../types';

// ─────────────────────────────────────────────────────────────────────────────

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
  riskBreakdown: { total: number; critical: number; high: number; medium: number; low: number };
}

// ── Format & Report Type Colors ─────────────────────────────────────────────

const iconMap = { FileSpreadsheet, FileText };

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
  general: {
    selected: 'border-mtu-turquoise-500 bg-gradient-to-r from-mtu-turquoise-50/50 to-mtu-navy-50/50 dark:from-mtu-turquoise-500/10 dark:to-mtu-navy-500/10',
    check: 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400',
  },
  courses: {
    selected: 'border-mtu-gold-500 bg-mtu-gold-50/50 dark:bg-mtu-gold-500/10',
    check: 'text-mtu-gold-600 dark:text-mtu-gold-400',
  },
  students: {
    selected: 'border-mtu-navy-500 bg-mtu-navy-50/50 dark:bg-mtu-navy-500/10',
    check: 'text-mtu-navy-600 dark:text-mtu-navy-300',
  },
  risk: {
    selected: 'border-mtu-orange-500 bg-mtu-orange-50/50 dark:bg-mtu-orange-500/10',
    check: 'text-mtu-orange-600 dark:text-mtu-orange-400',
  },
  sessions: {
    selected: 'border-mtu-turquoise-500 bg-mtu-turquoise-50/50 dark:bg-mtu-turquoise-500/10',
    check: 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400',
  },
};

// ═══════════════════════════════════════════════════════════════════════════════

export default function ExportCenter({
  isOpen,
  onClose,
  summary,
  coursesOverview = [],
  studentsAtRisk = [],
  riskBreakdown,
}: ExportCenterProps) {
  const [config, setConfig] = useState<ExportConfig>({
    format: 'pdf',
    reportType: 'general',
    includeCharts: true,
  });
  const [isExporting, setIsExporting] = useState(false);

  const dateStr = new Date().toLocaleDateString('tr-TR').replace(/\./g, '-');

  // ── Lazy Data Fetchers ──────────────────────────────────────────────────

  const fetchAllCourseSessions = async (): Promise<Array<{ courseName: string; courseCode: string; sessions: CourseSessionSummary[] }>> => {
    const result: Array<{ courseName: string; courseCode: string; sessions: CourseSessionSummary[] }> = [];
    for (const course of coursesOverview) {
      try {
        const sessions = await reportsApi.getAdminCourseSessions(course.courseId);
        result.push({ courseName: course.courseName, courseCode: course.courseCode, sessions });
      } catch { /* skip */ }
    }
    return result;
  };

  const fetchAllCourseStudents = async () => {
    const result: Array<{ courseName: string; courseCode: string; students: Array<any> }> = [];
    for (const course of coursesOverview) {
      try {
        const report = await reportsApi.getCourseReport(course.courseId);
        result.push({
          courseName: course.courseName,
          courseCode: course.courseCode,
          students: report.studentSummaries || [],
        });
      } catch { /* skip */ }
    }
    return result;
  };

  // ── PDF Export ──────────────────────────────────────────────────────────

  const exportToPDF = async (): Promise<void> => {
    if (!summary) {
      toast.error('Rapor verisi bulunamadı');
      return;
    }

    switch (config.reportType) {
      case 'general': {
        const [courseStudentData, courseSessions] = await Promise.all([
          fetchAllCourseStudents(),
          fetchAllCourseSessions(),
        ]);
        await exportAdminGeneralPDF({
          departmentName: summary.departmentName,
          summary: {
            totalCourses: summary.totalCourses,
            totalStudents: summary.totalStudents,
            totalTeachers: summary.totalTeachers,
            totalSessions: summary.totalSessions,
            attendanceRate: summary.attendanceRate,
            studentsAtRisk: summary.studentsAtRisk,
          },
          courses: coursesOverview,
          courseStudentData,
          riskBreakdown,
          studentsAtRisk,
          courseSessions,
        });
        break;
      }
      case 'courses': {
        await exportAdminCoursesPDF({
          departmentName: summary.departmentName,
          courses: coursesOverview,
        });
        break;
      }
      case 'students': {
        const courseStudentData = await fetchAllCourseStudents();
        await exportAdminStudentsPDF({
          departmentName: summary.departmentName,
          courseStudentData,
        });
        break;
      }
      case 'risk': {
        await exportAdminRiskPDF({
          departmentName: summary.departmentName,
          riskBreakdown,
          students: studentsAtRisk,
          coursesOverview,
        });
        break;
      }
      case 'sessions': {
        const courseSessions = await fetchAllCourseSessions();
        await exportAdminSessionsPDF({
          departmentName: summary.departmentName,
          courseSessions,
        });
        break;
      }
    }
  };

  // ── Excel Export (styled XLSX) ──────────────────────────────────────────

  const exportToExcel = async (): Promise<void> => {
    if (!summary) {
      toast.error('Rapor verisi bulunamadı');
      return;
    }
    const wb = XLSX.utils.book_new();

    if (config.reportType === 'general') {
      // Sheet 1: Özet
      const ozetHeaders = ['İstatistik', 'Değer'];
      const ozetData: (string | number)[][] = [
        ['Bölüm', summary?.departmentName || '-'],
        ['Fakülte', summary?.facultyName || '-'],
        ['Toplam Ders', summary?.totalCourses || 0],
        ['Toplam Öğrenci', summary?.totalStudents || 0],
        ['Toplam Öğretmen', summary?.totalTeachers || 0],
        ['Toplam Oturum', summary?.totalSessions || 0],
        ['Genel Katılım Oranı (%)', summary?.attendanceRate || 0],
        ['Riskli Öğrenci', summary?.studentsAtRisk || 0],
        ['Bekleyen Mazeret', summary?.pendingExcuses || 0],
      ];
      XLSX.utils.book_append_sheet(wb, createStyledSheet({
        title: 'Bölüm Genel Özet',
        subtitle: `${summary?.departmentName || ''} — ${new Date().toLocaleDateString('tr-TR')}`,
        headers: ozetHeaders,
        data: ozetData,
      }), 'Özet');

      // Sheet 2: Dersler
      const dersHeaders = ['#', 'Ders Kodu', 'Ders Adı', 'Tip', 'Öğretmen', 'Öğrenci', 'Oturum', 'Katılım (%)', 'Risk'];
      const dersRows = coursesOverview.map((c, i) => [
        i + 1, c.courseCode, c.courseName,
        translateSessionType(c.courseType),
        c.teacherName, c.enrolledStudentsCount,
        `${c.completedSessionsCount}/${c.plannedTotalSessionsCount || c.totalSessionsCount}`,
        c.attendanceRate, c.studentsAtRisk,
      ] as (string | number)[]);
      XLSX.utils.book_append_sheet(wb, createStyledSheet({
        title: 'Ders Listesi',
        headers: dersHeaders,
        data: dersRows,
        percentCols: [7],
        attendanceCol: 7,
        riskCols: [8],
      }), 'Dersler');

      // Sheet 3: Riskli Öğrenciler
      if (studentsAtRisk.length > 0) {
        const riskHeaders = ['#', 'Öğrenci No', 'Ad Soyad', 'Bölüm', 'Ders Kodu', 'Ders Adı', 'Oturum Türü', 'Toplam', 'Katıldığı', 'Kalan Hak', 'Katılım (%)', 'Seviye'];
        const riskRows = studentsAtRisk.map((s, i) => [
          i + 1, s.studentNumber, s.studentName, s.departmentName,
          s.courseCode, s.courseName, translateSessionType(s.sessionType),
          s.totalSessions, s.attendedSessions, s.remainingAbsences,
          s.attendanceRate, translateRiskLevel(s.riskLevel),
        ] as (string | number)[]);
        XLSX.utils.book_append_sheet(wb, createStyledSheet({
          title: 'Riskli Öğrenciler',
          subtitle: `${studentsAtRisk.length} öğrenci`,
          headers: riskHeaders,
          data: riskRows,
          percentCols: [10],
          attendanceCol: 10,
        }), 'Riskli Öğrenciler');
      }

      XLSX.writeFile(wb, `Bolum_Genel_Rapor_${dateStr}.xlsx`);

    } else if (config.reportType === 'courses') {
      const headers = ['#', 'Ders Kodu', 'Ders Adı', 'Tip', 'Öğretmen', 'Öğrenci', 'Tamamlanan', 'Toplam Oturum', 'Katılım (%)', 'Risk'];
      const rows = coursesOverview.map((c, i) => [
        i + 1, c.courseCode, c.courseName,
        translateSessionType(c.courseType),
        c.teacherName, c.enrolledStudentsCount,
        c.completedSessionsCount, c.plannedTotalSessionsCount || c.totalSessionsCount,
        c.attendanceRate, c.studentsAtRisk,
      ] as (string | number)[]);
      XLSX.utils.book_append_sheet(wb, createStyledSheet({
        title: 'Ders Performans Raporu',
        subtitle: `${summary?.departmentName || ''} — ${coursesOverview.length} ders`,
        headers,
        data: rows,
        percentCols: [8],
        attendanceCol: 8,
        riskCols: [9],
      }), 'Dersler');
      XLSX.writeFile(wb, `Ders_Raporu_${dateStr}.xlsx`);

    } else if (config.reportType === 'students') {
      const courseStudentData = await fetchAllCourseStudents();

      // Sheet 1: Özet
      const ozetHeaders = ['#', 'Ders Kodu', 'Ders Adı', 'Öğrenci Sayısı', 'Ort. Katılım (%)', 'Riskli'];
      const ozetRows = courseStudentData.map((cd, i) => {
        const avgAtt = cd.students.length > 0
          ? cd.students.reduce((s: number, st: any) => s + (st.attendancePercentage || 0), 0) / cd.students.length
          : 0;
        const riskCount = cd.students.filter((st: any) => st.isAtRisk).length;
        return [i + 1, cd.courseCode, cd.courseName, cd.students.length, parseFloat(avgAtt.toFixed(1)), riskCount] as (string | number)[];
      });
      XLSX.utils.book_append_sheet(wb, createStyledSheet({
        title: 'Öğrenci Raporu — Ders Özeti',
        subtitle: `${summary?.departmentName || ''}`,
        headers: ozetHeaders,
        data: ozetRows,
        percentCols: [4],
        attendanceCol: 4,
        riskCols: [5],
      }), 'Özet');

      // Per-course sheets
      for (const cd of courseStudentData) {
        if (cd.students.length === 0) continue;
        const sheetName = cd.courseCode.substring(0, 31); // Excel max 31 chars
        const headers = ['#', 'Öğrenci No', 'Ad Soyad', 'Toplam', 'Katıldığı', 'Teorik (%)', 'Uygulama (%)', 'Genel (%)', 'Durum'];
        const rows = cd.students.map((s: any, i: number) => [
          i + 1, s.studentNumber || '-', s.studentName || '-',
          s.totalSessions || 0, s.attendedSessions || 0,
          parseFloat((s.theoreticalAttendancePercentage || 0).toFixed(1)),
          parseFloat((s.practicalAttendancePercentage || 0).toFixed(1)),
          parseFloat((s.attendancePercentage || 0).toFixed(1)),
          s.status || (s.isAtRisk ? 'Risk' : 'Başarılı'),
        ] as (string | number)[]);
        XLSX.utils.book_append_sheet(wb, createStyledSheet({
          title: `${cd.courseCode} — ${cd.courseName}`,
          subtitle: `${cd.students.length} öğrenci`,
          headers,
          data: rows,
          percentCols: [5, 6, 7],
          attendanceCol: 7,
        }), sheetName);
      }
      XLSX.writeFile(wb, `Ogrenci_Raporu_${dateStr}.xlsx`);

    } else if (config.reportType === 'risk') {
      // Öğrencileri ikiye ayır
      const riskyStudents = studentsAtRisk.filter(s => s.remainingAbsences > 0 && s.remainingAbsences <= 2);
      const failedStudents = studentsAtRisk.filter(s => s.remainingAbsences <= 0);

      // Sheet 1: Risk Özeti
      const ozetHeaders = ['Risk Seviyesi', 'Sayı', 'Yüzde (%)'];
      const rb = riskBreakdown || { total: 0, critical: 0, high: 0, medium: 0, low: 0 };
      const rbTotal = (rb.total || 0);
      const total = rbTotal > 0 ? rbTotal : 1;
      const critical = rb.critical || 0;
      const high = rb.high || 0;
      const medium = rb.medium || 0;
      const low = rb.low || 0;
      const ozetRows: (string | number)[][] = [
        ['Kritik', critical, parseFloat(((critical / total) * 100).toFixed(1))],
        ['Yüksek', high, parseFloat(((high / total) * 100).toFixed(1))],
        ['Orta', medium, parseFloat(((medium / total) * 100).toFixed(1))],
        ['Düşük', low, parseFloat(((low / total) * 100).toFixed(1))],
        ['Toplam', rbTotal, rbTotal > 0 ? 100 : 0],
        [],
        ['Riskli Öğrenci (1-2 Hak)', riskyStudents.length, ''],
        ['Kalan Öğrenci (Hak Bitti)', failedStudents.length, ''],
      ];
      XLSX.utils.book_append_sheet(wb, createStyledSheet({
        title: 'Risk Analiz Özeti',
        subtitle: `${summary.departmentName || ''} — ${rbTotal} riskli öğrenci`,
        headers: ozetHeaders,
        data: ozetRows,
        percentCols: [2],
      }), 'Risk Özeti');

      // Sheet 2: Riskli Öğrenciler (1-2 hak kalan)
      const stuHeaders = ['#', 'Öğrenci No', 'Ad Soyad', 'Bölüm', 'Ders Kodu', 'Ders Adı', 'Oturum Türü', 'Toplam', 'Katıldığı', 'Kalan Hak', 'Katılım (%)', 'Seviye'];
      if (riskyStudents.length > 0) {
        const riskyRows = riskyStudents.map((s, i) => [
          i + 1, s.studentNumber, s.studentName, s.departmentName,
          s.courseCode, s.courseName, translateSessionType(s.sessionType),
          s.totalSessions, s.attendedSessions, s.remainingAbsences,
          s.attendanceRate, translateRiskLevel(s.riskLevel),
        ] as (string | number)[]);
        XLSX.utils.book_append_sheet(wb, createStyledSheet({
          title: 'Riskli Öğrenciler (1-2 Hak Kalan)',
          subtitle: `${riskyStudents.length} kayıt`,
          headers: stuHeaders,
          data: riskyRows,
          percentCols: [10],
          attendanceCol: 10,
        }), 'Riskli Öğrenciler');
      }

      // Sheet 3: Kalan Öğrenciler (devamsızlık aşıldı)
      if (failedStudents.length > 0) {
        const failedRows = failedStudents.map((s, i) => [
          i + 1, s.studentNumber, s.studentName, s.departmentName,
          s.courseCode, s.courseName, translateSessionType(s.sessionType),
          s.totalSessions, s.attendedSessions, s.remainingAbsences,
          s.attendanceRate, translateRiskLevel(s.riskLevel),
        ] as (string | number)[]);
        XLSX.utils.book_append_sheet(wb, createStyledSheet({
          title: 'Devamsızlıktan Kalan Öğrenciler',
          subtitle: `${failedStudents.length} kayıt`,
          headers: stuHeaders,
          data: failedRows,
          percentCols: [10],
          attendanceCol: 10,
        }), 'Kalan Öğrenciler');
      }

      // Sheet 4: Ders Bazında Risk Özeti
      if (coursesOverview.length > 0) {
        // Her ders için riskli ve kalan sayısını hesapla
        const courseRiskMap = new Map<string, { risky: number; failed: number }>();
        for (const s of studentsAtRisk) {
          const key = s.courseCode;
          if (!courseRiskMap.has(key)) courseRiskMap.set(key, { risky: 0, failed: 0 });
          const entry = courseRiskMap.get(key)!;
          if (s.remainingAbsences <= 0) entry.failed++;
          else if (s.remainingAbsences <= 2) entry.risky++;
        }

        const dersHeaders = ['#', 'Ders Kodu', 'Ders Adı', 'Toplam Öğrenci', 'Riskli', 'Kalan', 'Toplam Risk', 'Katılım (%)'];
        const dersRows = coursesOverview.map((c, i) => {
          const counts = courseRiskMap.get(c.courseCode) || { risky: 0, failed: 0 };
          return [
            i + 1, c.courseCode, c.courseName, c.enrolledStudentsCount,
            counts.risky, counts.failed, c.studentsAtRisk, c.attendanceRate,
          ] as (string | number)[];
        });
        XLSX.utils.book_append_sheet(wb, createStyledSheet({
          title: 'Ders Bazında Risk Özeti',
          subtitle: `${coursesOverview.length} ders`,
          headers: dersHeaders,
          data: dersRows,
          percentCols: [7],
          attendanceCol: 7,
          riskCols: [4, 5, 6],
        }), 'Ders Özeti');
      }

      XLSX.writeFile(wb, `Risk_Raporu_${dateStr}.xlsx`);

    } else if (config.reportType === 'sessions') {
      const courseSessions = await fetchAllCourseSessions();

      // Sheet 1: Genel tüm oturumlar
      const allHeaders = ['#', 'Ders Kodu', 'Ders Adı', 'Tarih', 'Saat', 'Tip', 'Sınıf', 'Bina', 'Katılan', 'Kayıtlı', 'Katılım (%)', 'Durum'];
      let rowIdx = 0;
      const allRows: (string | number)[][] = [];
      for (const cs of courseSessions) {
        for (const s of cs.sessions) {
          rowIdx++;
          const rate = s.enrolledStudentsCount > 0
            ? parseFloat(((s.attendedStudentsCount / s.enrolledStudentsCount) * 100).toFixed(1))
            : 0;
          allRows.push([
            rowIdx, cs.courseCode, cs.courseName,
            new Date(s.sessionDate).toLocaleDateString('tr-TR'),
            `${s.startTime} - ${s.endTime}`,
            s.sessionType === 'Theoretical' ? 'Teorik' : 'Uygulama',
            s.classroomName, s.buildingName || '-',
            s.attendedStudentsCount, s.enrolledStudentsCount,
            rate, s.isCompleted ? 'Tamamlandı' : 'Aktif',
          ]);
        }
      }
      XLSX.utils.book_append_sheet(wb, createStyledSheet({
        title: 'Tüm Oturumlar',
        subtitle: `${summary?.departmentName || ''} — ${allRows.length} oturum`,
        headers: allHeaders,
        data: allRows,
        percentCols: [10],
        attendanceCol: 10,
      }), 'Genel');

      // Per-course sheets
      for (const cs of courseSessions) {
        if (cs.sessions.length === 0) continue;
        const sheetName = cs.courseCode.substring(0, 31);
        const headers = ['#', 'Tarih', 'Saat', 'Tip', 'Sınıf', 'Bina', 'Katılan', 'Kayıtlı', 'Katılım (%)', 'Durum'];
        const rows = cs.sessions.map((s, i) => {
          const rate = s.enrolledStudentsCount > 0
            ? parseFloat(((s.attendedStudentsCount / s.enrolledStudentsCount) * 100).toFixed(1))
            : 0;
          return [
            i + 1, new Date(s.sessionDate).toLocaleDateString('tr-TR'),
            `${s.startTime} - ${s.endTime}`,
            s.sessionType === 'Theoretical' ? 'Teorik' : 'Uygulama',
            s.classroomName, s.buildingName || '-',
            s.attendedStudentsCount, s.enrolledStudentsCount,
            rate, s.isCompleted ? 'Tamamlandı' : 'Aktif',
          ] as (string | number)[];
        });
        XLSX.utils.book_append_sheet(wb, createStyledSheet({
          title: `${cs.courseCode} — ${cs.courseName}`,
          subtitle: `${cs.sessions.length} oturum`,
          headers,
          data: rows,
          percentCols: [8],
          attendanceCol: 8,
        }), sheetName);
      }

      XLSX.writeFile(wb, `Oturum_Raporu_${dateStr}.xlsx`);
    }
  };

  // ── Handle Export ───────────────────────────────────────────────────────

  const handleExport = async () => {
    setIsExporting(true);
    try {
      if (config.format === 'pdf') {
        await exportToPDF();
      } else {
        await exportToExcel();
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

  // ── Render ──────────────────────────────────────────────────────────────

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
                {EXPORT_FORMATS.map((format) => {
                  const Icon = iconMap[format.icon as keyof typeof iconMap];
                  const isSelected = config.format === format.value;
                  const colors = formatColors[format.value] || formatColors.pdf;
                  return (
                    <button
                      key={format.value}
                      onClick={() => setConfig({ ...config, format: format.value as ExportConfig['format'] })}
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
                {REPORT_TYPES.map((type) => {
                  const isSelected = config.reportType === type.value;
                  const colors = reportTypeColors[type.value] || reportTypeColors.general;
                  return (
                    <button
                      key={type.value}
                      onClick={() => setConfig({ ...config, reportType: type.value as ExportConfig['reportType'] })}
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
