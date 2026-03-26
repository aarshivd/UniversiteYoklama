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
  exportAdminExamsPDF,
} from '@/utils/pdfExport';
import {
  createStyledSheet,
  translateRiskLevel,
  translateSessionType,
} from '@/utils/excelExport';
import { reportsApi } from '@/services/api';
import type { AdminCourseOverview, StudentAtRiskDetail, CourseSessionSummary, TeacherRiskSummary, AdminReport } from '@/types/report.types';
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
  semesterId?: number;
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
  exams: {
    selected: 'border-red-500 bg-red-50/50 dark:bg-red-500/10',
    check: 'text-red-600 dark:text-red-400',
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
  semesterId,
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
      case 'exams': {
        if (!semesterId) {
          toast.error('Dönem seçilmedi');
          return;
        }
        const examData = await reportsApi.getExamAttendanceReport(semesterId);
        await exportAdminExamsPDF({
          departmentName: summary.departmentName,
          exams: examData,
        });
        break;
      }
    }
  };

  // ── Status Helper (same logic as PDF) ──────────────────────────────────
  const getDisplayStatus = (s: { status?: string; isAtRisk?: boolean; attendancePercentage?: number }): string => {
  
    if (s.status === 'Kaldı') return 'Kaldı';
    if (s.status === 'Riskli' || s.isAtRisk) return 'Riskli';
    if ((s.attendancePercentage ?? 0) < 30) return 'Kritik';
    if ((s.attendancePercentage ?? 0) < 50) return 'Riskli';
    return 'Başarılı';
  };

  // ── Excel Export (styled XLSX) ──────────────────────────────────────────

  const exportToExcel = async (): Promise<void> => {
  
    if (!summary) {
      toast.error('Rapor verisi bulunamadı');
      return;
    }
    const wb = XLSX.utils.book_new();

    if (config.reportType === 'general') {
      // Fetch additional data for comprehensive report
      let adminReport: AdminReport | null = null;
      try { adminReport = await reportsApi.getAdminGeneralReport(); } catch { /* ok */ }
      const courseStudentData = await fetchAllCourseStudents();

      // Sheet 1: Genel Özet
      const ozetHeaders = ['İstatistik', 'Değer'];
      const ozetData: (string | number)[][] = [
        ['Bölüm', summary.departmentName || '-'],
        ['Fakülte', summary.facultyName || '-'],
        ['Toplam Ders', summary.totalCourses || 0],
        ['Toplam Öğrenci', summary.totalStudents || 0],
        ['Toplam Öğretmen', summary.totalTeachers || 0],
        ['Toplam Oturum', summary.totalSessions || 0],
        ['Genel Katılım Oranı (%)', summary.attendanceRate || 0],
        ['Riskli Öğrenci', summary.studentsAtRisk || 0],
        ['Bekleyen Mazeret', summary.pendingExcuses || 0],
      ];
      XLSX.utils.book_append_sheet(wb, createStyledSheet({
        title: 'Bölüm Genel Özet',
        subtitle: `${summary.departmentName || ''} — ${new Date().toLocaleDateString('tr-TR')}`,
        headers: ozetHeaders,
        data: ozetData,
        percentCols: [],
        attendanceCol: undefined,
      }), 'Özet');

      // Sheet 2: Ders Performansı
      const dersHeaders = ['#', 'Ders Kodu', 'Ders Adı', 'Tip', 'Öğretmen', 'Öğrenci', 'Tamamlanan', 'Toplam Oturum', 'Katılım (%)', 'Riskli'];
      const dersRows = coursesOverview.map((c, i) => [
        i + 1, c.courseCode, c.courseName,
        translateSessionType(c.courseType),
        c.teacherName, c.enrolledStudentsCount,
        c.completedSessionsCount,
        c.plannedTotalSessionsCount || c.totalSessionsCount,
        c.attendanceRate, c.studentsAtRisk,
      ] as (string | number)[]);
      XLSX.utils.book_append_sheet(wb, createStyledSheet({
        title: 'Ders Performansı',
        subtitle: `${summary.departmentName} — ${coursesOverview.length} ders`,
        headers: dersHeaders,
        data: dersRows,
        percentCols: [8],
        attendanceCol: 8,
        riskCols: [9],
      }), 'Ders Performansı');

      // Sheet 3: Tüm Öğrenciler (flat list from all courses)
      const tumOgrHeaders = ['#', 'Öğrenci No', 'Ad Soyad', 'Ders Kodu', 'Ders Adı', 'Toplam', 'Katıldığı', 'Teorik (%)', 'Uyg. (%)', 'Genel (%)', 'Durum'];
      const tumOgrRows: (string | number)[][] = [];
      let ogrIdx = 0;
      for (const cd of courseStudentData) {
        for (const s of cd.students) {
          ogrIdx++;
          tumOgrRows.push([
            ogrIdx,
            s.studentNumber || '-',
            s.studentName || '-',
            cd.courseCode,
            cd.courseName,
            s.totalSessions || 0,
            s.attendedSessions || 0,
            parseFloat((s.theoreticalAttendancePercentage || 0).toFixed(1)),
            parseFloat((s.practicalAttendancePercentage || 0).toFixed(1)),
            parseFloat((s.attendancePercentage || 0).toFixed(1)),
            getDisplayStatus(s),
          ]);
        }
      }
      if (tumOgrRows.length > 0) {
        XLSX.utils.book_append_sheet(wb, createStyledSheet({
          title: 'Tüm Öğrenciler — Katılım Durumu',
          subtitle: `${summary.departmentName} — ${ogrIdx} kayıt`,
          headers: tumOgrHeaders,
          data: tumOgrRows,
          percentCols: [7, 8, 9],
          attendanceCol: 9,
        }), 'Tüm Öğrenciler');
      }

      // Sheet 4: Günlük Trend (from getAdminGeneralReport)
      if (adminReport?.dailyAttendance && adminReport.dailyAttendance.length > 0) {
        const trendHeaders = ['Tarih', 'Oturum Sayısı', 'Toplam Katılan', 'Katılım (%)'];
        const trendRows = adminReport.dailyAttendance.map(d => [
          new Date(d.date).toLocaleDateString('tr-TR'),
          d.totalSessions,
          d.totalAttendance,
          parseFloat((d.attendanceRate || 0).toFixed(1)),
        ] as (string | number)[]);
        XLSX.utils.book_append_sheet(wb, createStyledSheet({
          title: '30 Günlük Katılım Trendi',
          subtitle: `${summary.departmentName}`,
          headers: trendHeaders,
          data: trendRows,
          percentCols: [3],
          attendanceCol: 3,
        }), 'Günlük Trend');
      }

      // Sheet 5: Riskli Öğrenciler
      if (studentsAtRisk.length > 0) {
        const riskHeaders = ['#', 'Öğrenci No', 'Ad Soyad', 'Bölüm', 'Ders Kodu', 'Ders Adı', 'Oturum Türü', 'Toplam', 'Katıldığı', 'Kalan Hak', 'Katılım (%)', 'Risk Seviyesi'];
        const riskRows = studentsAtRisk.map((s, i) => [
          i + 1, s.studentNumber, s.studentName, s.departmentName,
          s.courseCode, s.courseName, translateSessionType(s.sessionType),
          s.totalSessions, s.attendedSessions, s.remainingAbsences,
          s.attendanceRate, translateRiskLevel(s.riskLevel),
        ] as (string | number)[]);
        XLSX.utils.book_append_sheet(wb, createStyledSheet({
          title: 'Riskli Öğrenciler',
          subtitle: `${studentsAtRisk.length} kayıt`,
          headers: riskHeaders,
          data: riskRows,
          percentCols: [10],
          attendanceCol: 10,
          riskCols: [9],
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
        const riskCount = cd.students.filter((st: any) => getDisplayStatus(st) !== 'Başarılı').length;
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
          getDisplayStatus(s),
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
      // Fetch detailed risk summary from backend (theo/prac breakdown per student)
      let riskSummary: TeacherRiskSummary | null = null;
      try { riskSummary = await reportsApi.getAdminRiskSummary(); } catch { /* ok */ }

      // Öğrencileri ikiye ayır
      const riskyStudents = studentsAtRisk.filter(s => s.remainingAbsences > 0 && s.remainingAbsences <= 2);
      const failedStudents = studentsAtRisk.filter(s => s.remainingAbsences <= 0);
      const totalRiskCount = studentsAtRisk.length;
      const uniqueCourses = new Set(studentsAtRisk.map(s => s.courseCode)).size;

      // Sheet 1: Risk Özeti — enhanced with criticalRiskCount, highRiskCount
      const ozetHeaders = ['Kategori', 'Sayı'];
      const ozetRows: (string | number)[][] = [
        ['Riskli Öğrenci (1-2 Hak Kalan)', riskyStudents.length],
        ['Devamsızlıktan Kalan (Hak Bitti)', failedStudents.length],
        ['Toplam Risk Kaydı', totalRiskCount],
        ['Kritik Risk', riskSummary ? riskSummary.criticalRiskCount : '-'],
        ['Yüksek Risk', riskSummary ? riskSummary.highRiskCount : '-'],
        ['Etkilenen Ders Sayısı', uniqueCourses],
      ];
      XLSX.utils.book_append_sheet(wb, createStyledSheet({
        title: 'Risk Analiz Özeti',
        subtitle: `${summary.departmentName} — ${totalRiskCount} riskli kayıt`,
        headers: ozetHeaders,
        data: ozetRows,
        percentCols: [],
        riskCols: [1],
      }), 'Risk Özeti');

      // Sheet 2: Riskli Öğrenciler (1-2 hak kalan)
      const stuHeaders = ['#', 'Öğrenci No', 'Ad Soyad', 'Bölüm', 'Ders Kodu', 'Ders Adı', 'Oturum Türü', 'Toplam', 'Katıldığı', 'Kalan Hak', 'Katılım (%)', 'Risk Seviyesi'];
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
          riskCols: [9],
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
          riskCols: [9],
        }), 'Kalan Öğrenciler');
      }

      // Sheet 4: Teorik-Uygulamalı Analizi (from riskSummary.courseRisks[].riskStudents[])
      if (riskSummary?.courseRisks && riskSummary.courseRisks.length > 0) {
        const tuHeaders = ['#', 'Öğrenci No', 'Ad Soyad', 'Ders Kodu', 'Ders Adı', 'T.Devamsız', 'T.Limit', 'T.Durum', 'U.Devamsız', 'U.Limit', 'U.Durum', 'Genel Risk'];
        const tuRows: (string | number)[][] = [];
        let tuIdx = 0;
        for (const cr of riskSummary.courseRisks) {
          for (const rs of cr.riskStudents || []) {
            tuIdx++;
            tuRows.push([
              tuIdx,
              rs.studentNumber,
              rs.studentName,
              cr.courseCode,
              cr.courseName,
              rs.theoreticalAbsences ?? '-',
              rs.theoreticalLimit ?? '-',
              translateRiskLevel(rs.theoreticalRiskLevel ?? ''),
              rs.practicalAbsences ?? '-',
              rs.practicalLimit ?? '-',
              translateRiskLevel(rs.practicalRiskLevel ?? ''),
              translateRiskLevel(rs.overallRiskLevel ?? ''),
            ]);
          }
        }
        if (tuRows.length > 0) {
          XLSX.utils.book_append_sheet(wb, createStyledSheet({
            title: 'Teorik — Uygulamalı Devamsızlık Analizi',
            subtitle: `${tuIdx} kayıt`,
            headers: tuHeaders,
            data: tuRows,
            percentCols: [],
            riskCols: [5, 8],
          }), 'T-U Analizi');
        }
      }

      // Sheet 5: Ders Risk Analizi (enriched with riskSummary data)
      if (coursesOverview.length > 0) {
        // Per-course counts from studentsAtRisk
        const courseRiskMap = new Map<string, { risky: number; failed: number }>();
        for (const s of studentsAtRisk) {
          const key = s.courseCode;
          if (!courseRiskMap.has(key)) courseRiskMap.set(key, { risky: 0, failed: 0 });
          const entry = courseRiskMap.get(key)!;
          if (s.remainingAbsences <= 0) entry.failed++;
          else if (s.remainingAbsences <= 2) entry.risky++;
        }
        // Critical counts from riskSummary.courseRisks
        const courseCriticalMap = new Map<number, number>();
        const courseRiskPctMap = new Map<number, number>();
        for (const cr of riskSummary?.courseRisks || []) {
          courseCriticalMap.set(cr.courseId, cr.studentsAtCriticalRisk ?? 0);
          courseRiskPctMap.set(cr.courseId, cr.riskPercentage ?? 0);
        }

        const dersHeaders = ['#', 'Ders Kodu', 'Ders Adı', 'Kayıtlı', 'Riskli', 'Kalan', 'Kritik', 'Risk (%)', 'Katılım (%)'];
        const dersRows = coursesOverview.map((c, i) => {
  
          const counts = courseRiskMap.get(c.courseCode) || { risky: 0, failed: 0 };
          const critical = courseCriticalMap.get(c.courseId) ?? 0;
          const riskPct = courseRiskPctMap.get(c.courseId) ?? parseFloat(((counts.risky + counts.failed) / Math.max(c.enrolledStudentsCount, 1) * 100).toFixed(1));
          return [
            i + 1, c.courseCode, c.courseName, c.enrolledStudentsCount,
            counts.risky, counts.failed, critical,
            parseFloat(riskPct.toFixed(1)), c.attendanceRate,
          ] as (string | number)[];
        });
        XLSX.utils.book_append_sheet(wb, createStyledSheet({
          title: 'Ders Risk Analizi',
          subtitle: `${coursesOverview.length} ders`,
          headers: dersHeaders,
          data: dersRows,
          percentCols: [7, 8],
          attendanceCol: 8,
          riskCols: [4, 5, 6],
        }), 'Ders Risk Analizi');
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
            translateSessionType(s.sessionType),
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
            translateSessionType(s.sessionType),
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

    } else if (config.reportType === 'exams') {
      if (!semesterId) {
        toast.error('Dönem seçilmedi');
        return;
      }
      const rawExamData = await reportsApi.getExamAttendanceReport(semesterId);
      // Sonuçlanmamış sınavları rapordan tamamen çıkar
      const examData = rawExamData.filter(e => e.isFinalized);

      // Sheet 1: Sınav Özeti
      const ozetHeaders = ['#', 'Ders Kodu', 'Ders Adı', 'Sınav Türü', 'Tarih', 'Saat', 'Sınıf', 'Öğretmen', 'Kayıtlı', 'Katılan', 'Katılım (%)', 'Durum'];
      const ozetRows = examData.map((e, i) => [
        i + 1, e.courseCode, e.courseName, e.examTypeName,
        e.examDate, e.timeRange, e.classroomName,
        e.teacherName || '-',
        e.enrolledCount,
        e.isFinalized ? e.attendedCount : '-',
        e.isFinalized ? parseFloat(e.attendanceRate.toFixed(1)) : '-',
        e.isFinalized ? 'Sonuçlandı' : 'Bekliyor',
      ] as (string | number)[]);
      XLSX.utils.book_append_sheet(wb, createStyledSheet({
        title: 'Sınav Yoklama Özeti',
        subtitle: `${summary?.departmentName || ''} — ${examData.length} sınav`,
        headers: ozetHeaders,
        data: ozetRows,
        percentCols: [10],
        attendanceCol: 10,
      }), 'Sınav Özeti');

      // Per-exam student sheets
      for (const exam of examData) {
        if (!exam.students || exam.students.length === 0) continue;
        const sheetName = `${exam.courseCode}-${exam.examTypeName}`.substring(0, 31);
        const headers = ['#', 'Öğrenci No', 'Ad Soyad', 'Durum', 'Yoklama Saati', 'Konum', 'Mesafe (m)', 'Mazeretli', 'Mazeret Nedeni'];
        const getStatus = (s: typeof exam.students[0]): string => {
  
          if (!exam.isFinalized) return '—';
          if (s.isPresent && s.isLocationValid) return 'Katıldı';
          if (s.isPresent && !s.isLocationValid) return 'Sınıf Dışı';
          if (s.isExcused) return 'Mazeretli';
          return 'Katılmadı';
        };
        const rows = exam.students.map((s, i) => [
          i + 1, s.studentNumber, s.studentName,
          getStatus(s),
          exam.isFinalized && s.attendanceTime ? s.attendanceTime.slice(0, 5) : '-',
          exam.isFinalized && s.isPresent ? (s.isLocationValid ? 'Geçerli' : 'Geçersiz') : '-',
          exam.isFinalized && s.distanceFromClassroom != null ? Math.round(s.distanceFromClassroom) : '-',
          exam.isFinalized ? (s.isExcused ? 'Evet' : 'Hayır') : '-',
          exam.isFinalized ? (s.excuseReason ?? '-') : '-',
        ] as (string | number)[]);
        XLSX.utils.book_append_sheet(wb, createStyledSheet({
          title: `${exam.courseCode} — ${exam.examTypeName}`,
          subtitle: `${exam.courseName} — ${exam.examDate}${!exam.isFinalized ? ' (Bekliyor)' : ''}`,
          headers,
          data: rows,
          percentCols: [],
        }), sheetName);
      }

      XLSX.writeFile(wb, `Sinav_Raporu_${dateStr}.xlsx`);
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
                  const colors = formatColors[format.value] ?? formatColors.pdf!;
                  return (
                    <button
                      key={format.value}
                      onClick={() => setConfig({ ...config, format: format.value as ExportConfig['format'] })}
                      className={`p-4 rounded-xl border-2 transition-all ${isSelected
                        ? colors.selected
                        : 'border-mtu-navy-100/50 dark:border-white/10 bg-mtu-navy-50/30 dark:bg-white/5 hover:border-mtu-navy-200 dark:hover:border-white/20'
                        }`}
                    >
                      <Icon
                        className={`w-6 h-6 mx-auto mb-2 ${isSelected ? colors.icon : 'text-mtu-gray-500 dark:text-mtu-gray-400'
                          }`}
                      />
                      <p
                        className={`text-sm font-medium ${isSelected ? 'text-mtu-navy-900 dark:text-white' : 'text-mtu-gray-500 dark:text-mtu-gray-400'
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
                  const colors = reportTypeColors[type.value] ?? reportTypeColors.general!;
                  return (
                    <button
                      key={type.value}
                      onClick={() => setConfig({ ...config, reportType: type.value as ExportConfig['reportType'] })}
                      className={`w-full p-3 rounded-xl border-2 text-left transition-all flex items-center justify-between ${isSelected
                        ? colors.selected
                        : 'border-mtu-navy-100/50 dark:border-white/10 bg-mtu-navy-50/30 dark:bg-white/5 hover:border-mtu-navy-200 dark:hover:border-white/20'
                        }`}
                    >
                      <div>
                        <p
                          className={`font-medium ${isSelected ? 'text-mtu-navy-900 dark:text-white' : 'text-mtu-gray-600 dark:text-mtu-gray-300'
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
