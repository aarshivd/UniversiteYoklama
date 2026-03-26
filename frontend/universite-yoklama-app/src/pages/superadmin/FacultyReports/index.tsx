'use client';


// ═══════════════════════════════════════════════════════════════════════════════
// FACULTY REPORTS PAGE
// Glassmorphism redesign with gradient header, colorful stats, dual-theme
// ═══════════════════════════════════════════════════════════════════════════════

import { useState } from 'react';
import { motion } from 'framer-motion';
import { FileBarChart, RefreshCw, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { Spinner } from '@/components/atoms/Spinner';
import { GlassCard } from '@/components/molecules/GlassCard';
import { toast } from '@/components/molecules/Toast';
import * as XLSX from 'xlsx-js-style';
import { exportFacultyCompleteReportPDF } from '@/utils/pdfExport';
import { superAdminApi } from '@/services/api/superAdminApi';
import { handleApiError } from '@/utils/errorHandler';

// Components
import ReportSummary from './components/ReportSummary';
import ReportFilters from './components/ReportFilters';
import DepartmentComparisonChart from './components/DepartmentComparisonChart';
import CoursePerformanceTable from './components/CoursePerformanceTable';
import ExportButtons from './components/ExportButtons';

// Hook & Types
import { useFacultyReports } from './hooks/useFacultyReports';
import { defaultFilters, type ReportFilters as FilterType, type ExportFormat } from './types';

// Animation variants
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

export default function FacultyReports() {
  // Filters state
  const [filters, setFilters] = useState<FilterType>(defaultFilters);

  // Fetch data
  const {
    overview,
    departments,
    courses,
    departmentChartData,
    summaryStats,
    topPerformers,
    bottomPerformers,
    isLoading,
    error,
    refetch,
  } = useFacultyReports({ filters });

  // ═══════════════════════════════════════════════════════════════════════════
  // EXCEL STİL SABİTLERİ (MTU Kurumsal)
  // ═══════════════════════════════════════════════════════════════════════════

  const BORDER_THIN = { style: 'thin' as const, color: { rgb: 'B0B0B0' } };
  const BORDER_ALL = { top: BORDER_THIN, bottom: BORDER_THIN, left: BORDER_THIN, right: BORDER_THIN };

  const titleStyle: XLSX.CellStyle = {
    font: { bold: true, color: { rgb: 'FFFFFF' }, sz: 14, name: 'Calibri' },
    fill: { fgColor: { rgb: '262F59' } },
    alignment: { horizontal: 'center', vertical: 'center' },
    border: BORDER_ALL,
  };

  const subTitleStyle: XLSX.CellStyle = {
    font: { bold: true, color: { rgb: 'FFFFFF' }, sz: 11, name: 'Calibri' },
    fill: { fgColor: { rgb: '12A7CD' } },
    alignment: { horizontal: 'center', vertical: 'center' },
    border: BORDER_ALL,
  };

  const headerStyle: XLSX.CellStyle = {
    font: { bold: true, color: { rgb: 'FFFFFF' }, sz: 10, name: 'Calibri' },
    fill: { fgColor: { rgb: '262F59' } },
    alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
    border: BORDER_ALL,
  };

  const sectionHeaderStyle: XLSX.CellStyle = {
    font: { bold: true, color: { rgb: 'FFFFFF' }, sz: 10, name: 'Calibri' },
    fill: { fgColor: { rgb: '12A7CD' } },
    alignment: { horizontal: 'left', vertical: 'center' },
    border: BORDER_ALL,
  };

  const courseHeaderStyle: XLSX.CellStyle = {
    font: { bold: true, color: { rgb: '262F59' }, sz: 10, name: 'Calibri' },
    fill: { fgColor: { rgb: 'E8D5B5' } },
    alignment: { horizontal: 'left', vertical: 'center' },
    border: BORDER_ALL,
  };

  const dataStyle: XLSX.CellStyle = {
    font: { sz: 10, name: 'Calibri' },
    alignment: { vertical: 'center' },
    border: BORDER_ALL,
  };

  const dataCenterStyle: XLSX.CellStyle = {
    font: { sz: 10, name: 'Calibri' },
    alignment: { horizontal: 'center', vertical: 'center' },
    border: BORDER_ALL,
  };

  const dataRightStyle: XLSX.CellStyle = {
    font: { sz: 10, name: 'Calibri' },
    alignment: { horizontal: 'right', vertical: 'center' },
    border: BORDER_ALL,
  };

  const kpiLabelStyle: XLSX.CellStyle = {
    font: { bold: true, sz: 10, name: 'Calibri', color: { rgb: '262F59' } },
    alignment: { vertical: 'center' },
    border: BORDER_ALL,
    fill: { fgColor: { rgb: 'F0F1F4' } },
  };

  const kpiValueStyle: XLSX.CellStyle = {
    font: { bold: true, sz: 11, name: 'Calibri', color: { rgb: '12A7CD' } },
    alignment: { horizontal: 'center', vertical: 'center' },
    border: BORDER_ALL,
  };

  const miniStatStyle: XLSX.CellStyle = {
    font: { sz: 9, name: 'Calibri', color: { rgb: '555555' } },
    alignment: { horizontal: 'center', vertical: 'center' },
    border: BORDER_ALL,
    fill: { fgColor: { rgb: 'F8F9FA' } },
  };

  const attendanceFontStyle = (rate: number): XLSX.CellStyle => {
  
    let rgb = 'EF4444';
    if (rate >= 80) rgb = '16B981';
    else if (rate >= 60) rgb = '12A7CD';
    else if (rate >= 40) rgb = 'F59E0B';
    return {
      font: { bold: true, sz: 10, name: 'Calibri', color: { rgb } },
      alignment: { horizontal: 'center', vertical: 'center' },
      border: BORDER_ALL,
    };
  };

  const riskFontStyle = (level: string): XLSX.CellStyle => {
  
    const colors: Record<string, string> = { 'Kritik': 'DC2626', 'Yüksek': 'EF7F1A', 'Orta': 'F59E0B', 'Düşük': '22C55E' };
    return {
      font: { bold: true, sz: 10, name: 'Calibri', color: { rgb: colors[level] || '000000' } },
      alignment: { horizontal: 'center', vertical: 'center' },
      border: BORDER_ALL,
    };
  };

  // Helper: Hücreye değer + stil yaz
  const setCell = (ws: XLSX.WorkSheet, r: number, c: number, value: string | number, style: XLSX.CellStyle): void => {
  
    const addr = XLSX.utils.encode_cell({ r, c });
    const t = typeof value === 'number' ? 'n' : 's';
    ws[addr] = { v: value, t, s: style };
  };

  // Helper: Merged başlık satırı yaz
  const setMergedRow = (ws: XLSX.WorkSheet, row: number, colCount: number, value: string, style: XLSX.CellStyle): void => {
  
    setCell(ws, row, 0, value, style);
    for (let c = 1; c < colCount; c++) {
      setCell(ws, row, c, '', style);
    }
    if (!ws['!merges']) ws['!merges'] = [];
    ws['!merges'].push({ s: { r: row, c: 0 }, e: { r: row, c: colCount - 1 } });
  };

  // Helper: Header satırı yaz
  const setHeaderRow = (ws: XLSX.WorkSheet, row: number, headers: string[], style: XLSX.CellStyle = headerStyle): void => {
  
    headers.forEach((h, c) => setCell(ws, row, c, h, style));
  };

  // Helper: Veri satırı yaz (stil seçenekleriyle)
  const setDataRow = (
    ws: XLSX.WorkSheet,
    row: number,
    values: (string | number)[],
    opts?: { percentCols?: number[]; centerCols?: number[]; rightCols?: number[]; riskCol?: number },
  ): void => {
  
    values.forEach((val, c) => {
  
      if (opts?.percentCols?.includes(c) && typeof val === 'number') {
        setCell(ws, row, c, val, attendanceFontStyle(val));
      } else if (opts?.riskCol === c && typeof val === 'string') {
        setCell(ws, row, c, val, riskFontStyle(val));
      } else if (opts?.centerCols?.includes(c)) {
        setCell(ws, row, c, val, dataCenterStyle);
      } else if (opts?.rightCols?.includes(c)) {
        setCell(ws, row, c, val, dataRightStyle);
      } else {
        setCell(ws, row, c, val, dataStyle);
      }
    });
  };

  // Helper: Worksheet ref alanını güncelle
  const updateRange = (ws: XLSX.WorkSheet, rowCount: number, colCount: number): void => {
  
    ws['!ref'] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: rowCount - 1, c: colCount - 1 } });
  };

  // ═══════════════════════════════════════════════════════════════════════════
  // EXPORT HANDLER
  // ═══════════════════════════════════════════════════════════════════════════

  const handleExport = async (format: ExportFormat) => {
  
    try {
      const dateStr = new Date().toLocaleDateString('tr-TR').replace(/\./g, '-');
      const dateFull = new Date().toLocaleDateString('tr-TR');

      // Tam kapsamlı rapor verisini ve riskli öğrenci verisini paralel getir
      const [completeReport, studentsAtRisk] = await Promise.all([
        superAdminApi.getCompleteReport(),
        superAdminApi.getStudentsAtRisk(),
      ]);

      switch (format) {
        case 'pdf': {
          await exportFacultyCompleteReportPDF(completeReport, studentsAtRisk);
          toast.success('PDF raporu başarıyla indirildi');
          break;
        }
        case 'excel': {
          const wb = XLSX.utils.book_new();
          const facultyName = completeReport.facultyName || overview?.facultyName || 'Fakülte';

          // ═════════════════════════════════════════════════════════════
          // SHEET 1: FAKÜLTE ÖZETİ
          // ═════════════════════════════════════════════════════════════
          {
            const ws = XLSX.utils.aoa_to_sheet([[]]);
            const cols = 9; // #, Bölüm Adı, Bölüm Kodu, Ders, Öğrenci, Öğretmen, Oturum, Katılım(%), Riskli
            let row = 0;

            // Başlık
            setMergedRow(ws, row++, cols, 'MALATYA TURGUT ÖZAL ÜNİVERSİTESİ - Fakülte Tam Kapsamlı Yoklama Raporu', titleStyle);
            setMergedRow(ws, row++, cols, `${facultyName} | Rapor Tarihi: ${dateFull}`, subTitleStyle);
            row++; // Boş satır

            // KPI tablosu
            const kpiItems: [string, string | number][] = [
              ['Toplam Bölüm', completeReport.totalDepartments],
              ['Toplam Ders', completeReport.totalCourses],
              ['Toplam Öğrenci', completeReport.totalStudents],
              ['Toplam Öğretmen', completeReport.totalTeachers],
              ['Toplam Oturum', completeReport.totalSessions],
              ['Genel Katılım Oranı (%)', parseFloat(completeReport.overallAttendanceRate.toFixed(1))],
              ['Riskli Öğrenci Sayısı', completeReport.totalStudentsAtRisk],
            ];
            setMergedRow(ws, row++, cols, 'GENEL İSTATİSTİKLER', sectionHeaderStyle);
            kpiItems.forEach(([label, value]) => {
  
              setCell(ws, row, 0, label, kpiLabelStyle);
              setCell(ws, row, 1, value, typeof value === 'number' ? kpiValueStyle : { ...kpiValueStyle, font: { ...kpiValueStyle.font!, bold: true } });
              // Merge label across 0, merge value across 1
              for (let c = 2; c < cols; c++) setCell(ws, row, c, '', dataStyle);
              row++;
            });

            row++; // Boş satır

            // Bölüm karşılaştırma tablosu
            setMergedRow(ws, row++, cols, 'BÖLÜM KARŞILAŞTIRMASI', sectionHeaderStyle);
            setHeaderRow(ws, row++, ['#', 'Bölüm Adı', 'Bölüm Kodu', 'Ders', 'Öğrenci', 'Öğretmen', 'Oturum', 'Katılım (%)', 'Riskli']);
            const sortedDepts = [...completeReport.departments].sort((a, b) => b.attendanceRate - a.attendanceRate);
            sortedDepts.forEach((d, i) => {
  
              setDataRow(ws, row++, [
                i + 1, d.departmentName, d.departmentCode, d.courseCount, d.studentCount,
                d.teacherCount, d.totalSessions, parseFloat(d.attendanceRate.toFixed(1)), d.studentsAtRisk,
              ], { percentCols: [7], centerCols: [0, 2, 3, 4, 5, 6, 8] });
            });

            ws['!cols'] = [
              { wch: 5 }, { wch: 35 }, { wch: 16 }, { wch: 10 }, { wch: 12 },
              { wch: 12 }, { wch: 10 }, { wch: 14 }, { wch: 10 },
            ];
            ws['!rows'] = [{ hpt: 32 }, { hpt: 26 }];
            updateRange(ws, row, cols);
            XLSX.utils.book_append_sheet(wb, ws, 'Fakülte Özeti');
          }

          // ═════════════════════════════════════════════════════════════
          // SHEET 2: BÖLÜM DETAY
          // ═════════════════════════════════════════════════════════════
          {
            const ws = XLSX.utils.aoa_to_sheet([[]]);
            const cols = 10; // #, Ders Kodu, Ders Adı, Tür, Öğretmen, Öğrenci, Oturum, Son Oturum, Katılım(%), Riskli
            let row = 0;

            setMergedRow(ws, row++, cols, 'BÖLÜM DETAYLARI', titleStyle);
            row++;

            for (const dept of completeReport.departments) {
              // Bölüm başlığı
              setMergedRow(ws, row++, cols, `${dept.departmentName} (${dept.departmentCode})`, sectionHeaderStyle);

              // Mini istatistikler
              const miniStats = `Ders: ${dept.courseCount}  |  Öğrenci: ${dept.studentCount}  |  Öğretmen: ${dept.teacherCount}  |  Oturum: ${dept.totalSessions}  |  Katılım: %${dept.attendanceRate.toFixed(1)}  |  Riskli: ${dept.studentsAtRisk}`;
              setMergedRow(ws, row++, cols, miniStats, miniStatStyle);

              // Ders tablosu başlığı
              setHeaderRow(ws, row++, ['#', 'Ders Kodu', 'Ders Adı', 'Tür', 'Öğretmen', 'Öğrenci', 'Oturum', 'Son Oturum', 'Katılım (%)', 'Riskli']);

              // Ders verileri
              dept.courses.forEach((c, i) => {
  
                setDataRow(ws, row++, [
                  i + 1, c.courseCode, c.courseName,
                  c.courseType === 'Theoretical' ? 'Teorik' : c.courseType === 'Practical' ? 'Uygulamalı' : c.courseType,
                  c.teacherName, c.studentCount, c.totalSessions,
                  c.lastSessionDate ? new Date(c.lastSessionDate).toLocaleDateString('tr-TR') : '-',
                  parseFloat(c.attendanceRate.toFixed(1)), c.studentsAtRisk,
                ], { percentCols: [8], centerCols: [0, 1, 3, 5, 6, 7, 9] });
              });

              row++; // Bölümler arası boşluk
            }

            ws['!cols'] = [
              { wch: 5 }, { wch: 16 }, { wch: 35 }, { wch: 14 }, { wch: 28 },
              { wch: 12 }, { wch: 10 }, { wch: 16 }, { wch: 14 }, { wch: 10 },
            ];
            ws['!rows'] = [{ hpt: 32 }];
            updateRange(ws, row, cols);
            XLSX.utils.book_append_sheet(wb, ws, 'Bölüm Detay');
          }

          // ═════════════════════════════════════════════════════════════
          // SHEET 3: DERS-OTURUM DETAY
          // ═════════════════════════════════════════════════════════════
          {
            const ws = XLSX.utils.aoa_to_sheet([[]]);
            const cols = 8; // #, Tarih, Saat, Tür, Sınıf, Kayıtlı, Katılan, Katılım(%)
            let row = 0;

            setMergedRow(ws, row++, cols, 'DERS-OTURUM DETAYLARI', titleStyle);
            row++;

            for (const dept of completeReport.departments) {
              for (const course of dept.courses) {
                if (course.sessions.length === 0) continue;

                // Ders başlığı
                setMergedRow(ws, row++, cols, `${course.courseCode} - ${course.courseName} (${dept.departmentName})`, courseHeaderStyle);

                // Ders mini istatistikleri
                const courseStats = `Öğretmen: ${course.teacherName}  |  Öğrenci: ${course.studentCount}  |  Toplam Oturum: ${course.totalSessions}  |  Katılım: %${course.attendanceRate.toFixed(1)}`;
                setMergedRow(ws, row++, cols, courseStats, miniStatStyle);

                // Oturum tablosu başlığı
                setHeaderRow(ws, row++, ['#', 'Tarih', 'Saat', 'Tür', 'Sınıf', 'Kayıtlı', 'Katılan', 'Katılım (%)'], {
                  ...headerStyle,
                  fill: { fgColor: { rgb: '12A7CD' } },
                });

                // Oturum verileri
                course.sessions.forEach((s, i) => {
  
                  setDataRow(ws, row++, [
                    i + 1,
                    new Date(s.sessionDate).toLocaleDateString('tr-TR'),
                    `${s.startTime} - ${s.endTime}`,
                    s.sessionType === 'Theoretical' ? 'Teorik' : s.sessionType === 'Practical' ? 'Uygulamalı' : s.sessionType,
                    s.classroomName,
                    s.enrolledStudents,
                    s.attendedStudents,
                    parseFloat(s.attendanceRate.toFixed(1)),
                  ], { percentCols: [7], centerCols: [0, 1, 2, 3, 5, 6] });
                });

                row++; // Dersler arası boşluk
              }
            }

            ws['!cols'] = [
              { wch: 5 }, { wch: 16 }, { wch: 22 }, { wch: 14 },
              { wch: 22 }, { wch: 12 }, { wch: 12 }, { wch: 14 },
            ];
            ws['!rows'] = [{ hpt: 32 }];
            updateRange(ws, row, cols);
            XLSX.utils.book_append_sheet(wb, ws, 'Ders-Oturum Detay');
          }

          // ═════════════════════════════════════════════════════════════
          // SHEET 4: OTURUMLAR (DÜZ LİSTE)
          // ═════════════════════════════════════════════════════════════
          {
            const ws = XLSX.utils.aoa_to_sheet([[]]);
            const cols = 11;
            let row = 0;

            setMergedRow(ws, row++, cols, 'TÜM OTURUMLAR', titleStyle);
            setHeaderRow(ws, row++, ['#', 'Bölüm', 'Ders Kodu', 'Ders Adı', 'Öğretmen', 'Tarih', 'Saat', 'Tür', 'Sınıf', 'Kayıtlı / Katılan', 'Katılım (%)']);

            let idx = 1;
            for (const dept of completeReport.departments) {
              for (const course of dept.courses) {
                for (const s of course.sessions) {
                  setDataRow(ws, row++, [
                    idx++,
                    dept.departmentName,
                    course.courseCode,
                    course.courseName,
                    course.teacherName,
                    new Date(s.sessionDate).toLocaleDateString('tr-TR'),
                    `${s.startTime} - ${s.endTime}`,
                    s.sessionType === 'Theoretical' ? 'Teorik' : s.sessionType === 'Practical' ? 'Uygulamalı' : s.sessionType,
                    s.classroomName,
                    `${s.attendedStudents} / ${s.enrolledStudents}`,
                    parseFloat(s.attendanceRate.toFixed(1)),
                  ], { percentCols: [10], centerCols: [0, 2, 5, 6, 7, 9] });
                }
              }
            }

            ws['!cols'] = [
              { wch: 5 }, { wch: 30 }, { wch: 14 }, { wch: 30 }, { wch: 26 },
              { wch: 14 }, { wch: 22 }, { wch: 14 }, { wch: 20 }, { wch: 18 }, { wch: 14 },
            ];
            ws['!rows'] = [{ hpt: 32 }, { hpt: 28 }];
            updateRange(ws, row, cols);
            XLSX.utils.book_append_sheet(wb, ws, 'Oturumlar');
          }

          // ═════════════════════════════════════════════════════════════
          // SHEET 5: RİSKLİ ÖĞRENCİLER
          // ═════════════════════════════════════════════════════════════
          {
            const ws = XLSX.utils.aoa_to_sheet([[]]);
            const cols = 11;
            let row = 0;

            setMergedRow(ws, row++, cols, `RİSKLİ ÖĞRENCİLER (${studentsAtRisk.length} öğrenci)`, titleStyle);
            setHeaderRow(ws, row++, ['#', 'Öğrenci No', 'Ad Soyad', 'Bölüm', 'Ders', 'Tür', 'Toplam Oturum', 'Katılan', 'Kalan Hak', 'Katılım (%)', 'Risk Seviyesi']);

            studentsAtRisk.forEach((s, i) => {
  
              const riskLabel = s.riskLevel === 'Critical' ? 'Kritik' : s.riskLevel === 'High' ? 'Yüksek' : s.riskLevel === 'Medium' ? 'Orta' : 'Düşük';
              setDataRow(ws, row++, [
                i + 1,
                s.studentNumber,
                s.studentName,
                s.departmentName,
                `${s.courseCode} - ${s.courseName}`,
                s.sessionType === 'Theoretical' ? 'Teorik' : 'Uygulamalı',
                s.totalSessions,
                s.attendedSessions,
                s.remainingAbsences,
                parseFloat(s.attendanceRate.toFixed(1)),
                riskLabel,
              ], { percentCols: [9], centerCols: [0, 1, 5, 6, 7, 8], riskCol: 10 });
            });

            ws['!cols'] = [
              { wch: 5 }, { wch: 14 }, { wch: 24 }, { wch: 28 }, { wch: 32 },
              { wch: 14 }, { wch: 14 }, { wch: 12 }, { wch: 12 }, { wch: 14 }, { wch: 16 },
            ];
            ws['!rows'] = [{ hpt: 32 }, { hpt: 28 }];
            updateRange(ws, row, cols);
            XLSX.utils.book_append_sheet(wb, ws, 'Riskli Öğrenciler');
          }

          XLSX.writeFile(wb, `MTU_Fakulte_Tam_Rapor_${dateStr}.xlsx`);
          toast.success('Excel raporu başarıyla indirildi');
          break;
        }
      }
    } catch (error) {
      handleApiError(error);
      toast.error('Rapor dışa aktarılırken hata oluştu');
    }
  };

  // Loading state
  if (isLoading && !overview) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-600 dark:text-mtu-gray-400">Raporlar yükleniyor...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="p-6">
        <GlassCard variant="light" padding="lg">
          <div className="text-center">
            <div className="mx-auto mb-4 w-fit p-3 rounded-xl bg-linear-to-br from-orange-100 to-orange-50 dark:from-orange-500/20 dark:to-orange-400/10 border border-orange-200/50 dark:border-orange-500/20">
              <AlertTriangle className="w-8 h-8 text-orange-600 dark:text-orange-400" />
            </div>
            <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white mb-2">
              Raporlar Yüklenemedi
            </h3>
            <p className="text-mtu-gray-600 dark:text-mtu-gray-400 mb-4">
              Veriler yüklenirken bir hata oluştu. Lütfen tekrar deneyin.
            </p>
            <Button onClick={() => refetch()} variant="primary">
              <RefreshCw className="w-4 h-4 mr-2" />
              Yeniden Dene
            </Button>
          </div>
        </GlassCard>
      </div>
    );
  }

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Header */}
      <motion.div variants={itemVariants}>
        <GlassCard variant="gradient" padding="lg" shadow="lg">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="p-2.5 rounded-xl bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20 shadow-sm">
                <FileBarChart className="w-7 h-7 text-mtu-turquoise-600 dark:text-mtu-turquoise-300" />
              </div>
              <div>
                <div className="flex items-center gap-3 flex-wrap">
                  <h1 className="text-2xl font-bold text-white">Fakülte Raporları</h1>
                  <Badge variant="primary">{summaryStats.totalDepartments} bölüm</Badge>
                </div>
                <p className="text-mtu-gray-200 dark:text-mtu-gray-300 mt-1">
                  {overview?.facultyName || 'Fakülte'} detaylı performans analizi
                </p>
              </div>
            </div>
          </div>
        </GlassCard>
      </motion.div>

      {/* Summary Stats */}
      <motion.div variants={itemVariants}>
        <ReportSummary
          stats={summaryStats}
          topPerformers={topPerformers}
          bottomPerformers={bottomPerformers}
          isLoading={isLoading}
        />
      </motion.div>

      {/* Filters & Export Row */}
      <motion.div variants={itemVariants} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <ReportFilters
            filters={filters}
            onChange={setFilters}
            departments={departments}
          />
        </div>
        <div>
          <ExportButtons onExport={handleExport} isLoading={isLoading} />
        </div>
      </motion.div>

      {/* Department Comparison Chart */}
      <motion.div variants={itemVariants}>
        <DepartmentComparisonChart
          data={departmentChartData}
          isLoading={isLoading}
        />
      </motion.div>

      {/* Course Performance Table */}
      <motion.div variants={itemVariants}>
        <CoursePerformanceTable courses={courses} isLoading={isLoading} />
      </motion.div>
    </motion.div>
  );
}
