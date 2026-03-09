// ═══════════════════════════════════════════════════════════════
// PDF GLOBAL — AlfaAdmin (Rektör) düzeyinde PDF exportları
// Tam rapor, genel özet, fakülte, ders ve risk raporları
// ═══════════════════════════════════════════════════════════════

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { FacultyAttendanceSummary, FacultyCourseAttendance } from '@/types/admin.types';
import type { StudentAtRiskDetail } from '@/types/report.types';
import {
  MTU, attendanceColor, registerFont, safeRate, loadLogo,
  addPremiumHeader, addSectionDivider, addPremiumCards, addPremiumFooter,
  premiumTableDefaults, attendanceCellHook, checkPageBreak,
  drawHorizontalBarChart, safeFacultyName, translateRiskLevel, translateSessionType,
} from './pdfCore';

// ═══════════════════════════════════════════════════════════════
// GLOBAL COMPLETE REPORT (Tam Rapor — Tüm bölümler tek PDF)
// ═══════════════════════════════════════════════════════════════

interface AttendanceSummaryStats {
  totalSessions: number;
  totalAttendanceRecords: number;
  overallAttendanceRate: number;
  totalStudentsAtRisk: number;
  totalCourses: number;
  totalFaculties: number;
}

export async function exportGlobalCompletePDF(data: {
  summaryStats: AttendanceSummaryStats;
  faculties: FacultyAttendanceSummary[];
  coursesReport: FacultyCourseAttendance[];
  studentsAtRisk: StudentAtRiskDetail[];
}): Promise<void> {
  const doc = new jsPDF('p', 'mm', 'a4');
  registerFont(doc);
  const logo = await loadLogo();
  const { summaryStats, faculties, coursesReport, studentsAtRisk } = data;

  // ════════════════════════════════════════════════════════════
  // BÖLÜM 1: GENEL ÖZET
  // ════════════════════════════════════════════════════════════

  let y = addPremiumHeader(doc, {
    title: 'Üniversite Yoklama Tam Raporu',
    subtitle: `${summaryStats.totalFaculties} Fakülte · ${summaryStats.totalCourses} Ders · ${summaryStats.totalSessions} Oturum`,
    generatedBy: 'Rektör',
    logo,
  });

  y = addPremiumCards(doc, y + 2, [
    { label: 'Toplam Oturum', value: summaryStats.totalSessions, accent: MTU.turquoise },
    { label: 'Yoklama Kaydı', value: summaryStats.totalAttendanceRecords, accent: MTU.navy },
    { label: 'Katılım Oranı', value: `%${safeRate(summaryStats.overallAttendanceRate)}`, accent: attendanceColor(summaryStats.overallAttendanceRate ?? 0) },
    { label: 'Riskli Öğrenci', value: summaryStats.totalStudentsAtRisk, accent: summaryStats.totalStudentsAtRisk > 0 ? MTU.error : MTU.success },
    { label: 'Aktif Ders', value: summaryStats.totalCourses, accent: MTU.gold },
    { label: 'Fakülte Sayısı', value: summaryStats.totalFaculties, accent: MTU.orange },
  ]);

  if (faculties.length > 0) {
    y = addSectionDivider(doc, 'Fakülte Özeti', y + 4);

    autoTable(doc, {
      startY: y,
      head: [['#', 'Fakülte', 'Kod', 'Dekan', 'Bölüm', 'Ders', 'Öğrt.', 'Öğrenci', 'Oturum', 'Katılım', 'Riskli', 'Dersten Kaldı', 'Devam']],
      body: faculties.map((f, i) => [
        i + 1,
        safeFacultyName(f),
        f.facultyCode || '-',
        f.deanName || '-',
        f.departmentCount,
        f.courseCount,
        f.teacherCount,
        f.studentCount,
        f.totalSessions,
        `%${safeRate(f.attendanceRate)}`,
        f.studentsAtRisk,
        f.studentsExceeded,
        f.studentsContinuing,
      ]),
      ...premiumTableDefaults(),
      styles: { ...premiumTableDefaults().styles, fontSize: 6.5, cellPadding: 2 },
      columnStyles: {
        0: { cellWidth: 6, halign: 'center' },
        1: { cellWidth: 'auto' },
        2: { cellWidth: 10 },
        3: { cellWidth: 20 },
        4: { cellWidth: 10, halign: 'center' },
        5: { cellWidth: 10, halign: 'center' },
        6: { cellWidth: 10, halign: 'center' },
        7: { cellWidth: 14, halign: 'center' },
        8: { cellWidth: 12, halign: 'center' },
        9: { cellWidth: 14, halign: 'center' },
        10: { cellWidth: 12, halign: 'center' },
        11: { cellWidth: 10, halign: 'center' },
        12: { cellWidth: 12, halign: 'center' },
      },
      didDrawCell: (cellData: any) => {
        attendanceCellHook(9)(cellData);
        if ((cellData.column.index === 10 || cellData.column.index === 11) && cellData.section === 'body') {
          const val = Number(cellData.cell.raw);
          if (val > 0) {
            cellData.cell.styles.textColor = MTU.error;
            cellData.cell.styles.fontStyle = 'bold';
          }
        }
      },
    });
  }

  if (faculties.length > 0) {
    const tableEndY = (doc as any).lastAutoTable?.finalY ?? y + 30;
    const chartY = checkPageBreak(doc, 60, tableEndY + 6);
    y = drawHorizontalBarChart(doc, chartY, faculties.map(f => ({
      label: safeFacultyName(f),
      value: f.attendanceRate,
      color: attendanceColor(f.attendanceRate),
    })), 'Fakülte Katılım Karşılaştırması');
  }

  // ════════════════════════════════════════════════════════════
  // BÖLÜM 2: DERS RAPORU (yeni sayfa)
  // ════════════════════════════════════════════════════════════

  if (coursesReport.length > 0) {
    doc.addPage();
    y = 14;
    y = addSectionDivider(doc, 'Ders Katılım Raporu', y);

    autoTable(doc, {
      startY: y,
      head: [['#', 'Ders Kodu', 'Ders Adı', 'Tür', 'Öğretmen', 'Bölüm', 'Öğrenci', 'Oturum', 'Katılım', 'Riskli', 'Son Oturum']],
      body: coursesReport.map((c, i) => [
        i + 1,
        c.courseCode,
        c.courseName,
        translateSessionType(c.courseType),
        c.teacherName,
        c.departmentName,
        c.studentCount,
        c.totalSessions,
        `%${safeRate(c.attendanceRate)}`,
        c.studentsAtRisk,
        c.lastSessionDate ? new Date(c.lastSessionDate).toLocaleDateString('tr-TR') : '-',
      ]),
      ...premiumTableDefaults(),
      styles: { ...premiumTableDefaults().styles, fontSize: 7 },
      columnStyles: {
        0: { cellWidth: 7, halign: 'center' },
        1: { cellWidth: 16 },
        2: { cellWidth: 'auto' },
        3: { cellWidth: 18 },
        4: { cellWidth: 26 },
        5: { cellWidth: 22 },
        6: { cellWidth: 14, halign: 'center' },
        7: { cellWidth: 14, halign: 'center' },
        8: { cellWidth: 16, halign: 'center' },
        9: { cellWidth: 14, halign: 'center' },
        10: { cellWidth: 20, halign: 'center' },
      },
      didDrawCell: (cellData: any) => {
        attendanceCellHook(8)(cellData);
        if (cellData.column.index === 9 && cellData.section === 'body') {
          const val = Number(cellData.cell.raw);
          if (val > 0) {
            cellData.cell.styles.textColor = MTU.error;
            cellData.cell.styles.fontStyle = 'bold';
          }
        }
      },
    });
  }

  // ════════════════════════════════════════════════════════════
  // BÖLÜM 3: DERS GRAFİKLERİ (yeni sayfa)
  // ════════════════════════════════════════════════════════════

  const activeCourses = coursesReport.filter(c => c.totalSessions > 0);
  if (activeCourses.length > 0) {
    doc.addPage();
    y = 14;

    const topCourses = [...activeCourses].sort((a, b) => b.attendanceRate - a.attendanceRate).slice(0, 10);
    y = drawHorizontalBarChart(doc, y, topCourses.map(c => ({
      label: `${c.courseCode} - ${c.courseName}`,
      value: c.attendanceRate,
      color: attendanceColor(c.attendanceRate),
    })), 'En Yüksek Katılımlı Dersler');

    const bottomCourses = [...activeCourses].sort((a, b) => a.attendanceRate - b.attendanceRate).slice(0, 10);
    if (bottomCourses.length > 0 && (bottomCourses[0]?.attendanceRate ?? 100) < 80) {
      y = checkPageBreak(doc, 60, y + 4);
      y = drawHorizontalBarChart(doc, y, bottomCourses.map(c => ({
        label: `${c.courseCode} - ${c.courseName}`,
        value: c.attendanceRate,
        color: attendanceColor(c.attendanceRate),
      })), 'En Düşük Katılımlı Dersler');
    }
  }

  // ════════════════════════════════════════════════════════════
  // BÖLÜM 4: DEVAMSIZLIK DURUMU (yeni sayfa)
  // ════════════════════════════════════════════════════════════

  doc.addPage();
  y = 14;
  y = addSectionDivider(doc, 'Fakülte Risk Durumu', y);

  const totalStudents = faculties.reduce((s, f) => s + f.studentCount, 0);
  const totalRisk = studentsAtRisk.length;
  const riskRate = totalStudents > 0 ? (totalRisk / totalStudents) * 100 : 0;
  const affectedFaculties = faculties.filter(f => f.studentsAtRisk > 0).length;

  y = addPremiumCards(doc, y + 2, [
    { label: 'Riskli Öğrenci', value: totalRisk, accent: totalRisk > 0 ? MTU.error : MTU.success },
    { label: 'Risk Oranı', value: `%${riskRate.toFixed(1)}`, accent: attendanceColor(100 - riskRate) },
    { label: 'Etkilenen Fakülte', value: affectedFaculties, accent: MTU.orange },
  ]);

  autoTable(doc, {
    startY: y + 2,
    head: [['#', 'Fakülte', 'Dekan', 'Toplam Öğrenci', 'Riskli', 'Dersten Kaldı', 'Devam Eden', 'Risk Oranı (%)']],
    body: faculties.map((f, i) => [
      i + 1,
      safeFacultyName(f),
      f.deanName || '-',
      f.studentCount,
      f.studentsAtRisk,
      f.studentsExceeded,
      f.studentsContinuing,
      f.studentCount > 0 ? `%${((f.studentsAtRisk / f.studentCount) * 100).toFixed(1)}` : '%0',
    ]),
    ...premiumTableDefaults(),
    columnStyles: {
      0: { cellWidth: 8, halign: 'center' },
      1: { cellWidth: 'auto' },
      2: { cellWidth: 28 },
      3: { cellWidth: 25, halign: 'center' },
      4: { cellWidth: 20, halign: 'center' },
      5: { cellWidth: 16, halign: 'center' },
      6: { cellWidth: 22, halign: 'center' },
      7: { cellWidth: 25, halign: 'center' },
    },
    didDrawCell: (cellData: any) => {
      if ((cellData.column.index === 4 || cellData.column.index === 5) && cellData.section === 'body') {
        const val = Number(cellData.cell.raw);
        if (val > 0) {
          cellData.cell.styles.textColor = MTU.error;
          cellData.cell.styles.fontStyle = 'bold';
        }
      }
      if (cellData.column.index === 7 && cellData.section === 'body') {
        const raw = String(cellData.cell.raw);
        const num = parseFloat(raw.replace('%', ''));
        if (!isNaN(num) && num > 10) {
          cellData.cell.styles.textColor = MTU.error;
          cellData.cell.styles.fontStyle = 'bold';
        } else if (!isNaN(num) && num > 5) {
          cellData.cell.styles.textColor = MTU.warning;
          cellData.cell.styles.fontStyle = 'bold';
        }
      }
    },
  });

  const riskFaculties = faculties.filter(f => f.studentCount > 0);
  if (riskFaculties.length > 0) {
    const riskChartY = (doc as any).lastAutoTable?.finalY ?? y + 30;
    const chartStartY = checkPageBreak(doc, riskFaculties.length * 10 + 20, riskChartY + 6);
    y = drawHorizontalBarChart(doc, chartStartY, riskFaculties.map(f => ({
      label: safeFacultyName(f),
      value: f.studentCount > 0 ? (f.studentsAtRisk / f.studentCount) * 100 : 0,
      color: MTU.error,
    })), 'Fakülte Risk Oranları (%)');
  }

  if (studentsAtRisk.length > 0) {
    const detailY = (doc as any).lastAutoTable?.finalY ?? y + 30;
    const startY2 = checkPageBreak(doc, 30, detailY + 6);
    const sectionY = addSectionDivider(doc, 'Riskli Öğrenci Detay Tablosu', startY2);

    autoTable(doc, {
      startY: sectionY,
      head: [['#', 'Öğr. No', 'Ad Soyad', 'Bölüm', 'Ders Kodu', 'Ders Adı', 'Tür', 'Toplam', 'Katıldığı', 'Kalan', 'Katılım', 'Seviye']],
      body: studentsAtRisk.map((s, i) => [
        i + 1,
        s.studentNumber,
        s.studentName,
        s.departmentName,
        s.courseCode,
        s.courseName,
        translateSessionType(s.sessionType),
        s.totalSessions,
        s.attendedSessions,
        s.remainingAbsences,
        `%${safeRate(s.attendanceRate)}`,
        translateRiskLevel(s.riskLevel),
      ]),
      ...premiumTableDefaults(),
      styles: { ...premiumTableDefaults().styles, fontSize: 6.5, cellPadding: 2 },
      columnStyles: {
        0: { cellWidth: 6, halign: 'center' },
        1: { cellWidth: 16 },
        2: { cellWidth: 'auto' },
        3: { cellWidth: 20 },
        4: { cellWidth: 14 },
        5: { cellWidth: 'auto' },
        6: { cellWidth: 14 },
        7: { cellWidth: 12, halign: 'center' },
        8: { cellWidth: 14, halign: 'center' },
        9: { cellWidth: 10, halign: 'center' },
        10: { cellWidth: 14, halign: 'center' },
        11: { cellWidth: 14, halign: 'center' },
      },
      didDrawCell: (cellData: any) => {
        attendanceCellHook(10)(cellData);
        if (cellData.column.index === 11 && cellData.section === 'body') {
          const text = String(cellData.cell.raw);
          if (text === 'Kritik') {
            cellData.cell.styles.textColor = MTU.error;
            cellData.cell.styles.fontStyle = 'bold';
          } else if (text === 'Yüksek') {
            cellData.cell.styles.textColor = MTU.orange;
            cellData.cell.styles.fontStyle = 'bold';
          } else if (text === 'Orta') {
            cellData.cell.styles.textColor = MTU.warning;
          }
        }
        if (cellData.column.index === 9 && cellData.section === 'body') {
          const val = Number(cellData.cell.raw);
          if (val <= 1) {
            cellData.cell.styles.textColor = MTU.error;
            cellData.cell.styles.fontStyle = 'bold';
          } else if (val <= 3) {
            cellData.cell.styles.textColor = MTU.warning;
            cellData.cell.styles.fontStyle = 'bold';
          }
        }
      },
    });
  }

  addPremiumFooter(doc);

  const dateStr = new Date().toLocaleDateString('tr-TR').replace(/\./g, '-');
  doc.save(`MTU_Tam_Rapor_${dateStr}.pdf`);
}

// ═══════════════════════════════════════════════════════════════
// GENEL ÖZET PDF (AlfaAdmin — Rektör)
// ═══════════════════════════════════════════════════════════════

export async function exportGlobalGeneralPDF(data: {
  summaryStats: AttendanceSummaryStats;
  faculties: FacultyAttendanceSummary[];
  coursesReport: FacultyCourseAttendance[];
}): Promise<void> {
  const doc = new jsPDF('p', 'mm', 'a4');
  registerFont(doc);
  const logo = await loadLogo();
  const { summaryStats, faculties, coursesReport } = data;

  let y = addPremiumHeader(doc, {
    title: 'Üniversite Yoklama Raporu',
    subtitle: `Genel Özet — ${summaryStats.totalFaculties} Fakülte · ${summaryStats.totalCourses} Ders · ${summaryStats.totalSessions} Oturum`,
    generatedBy: 'Rektör',
    logo,
  });

  y = addPremiumCards(doc, y + 2, [
    { label: 'Toplam Oturum', value: summaryStats.totalSessions, accent: MTU.turquoise },
    { label: 'Yoklama Kaydı', value: summaryStats.totalAttendanceRecords, accent: MTU.navy },
    { label: 'Katılım Oranı', value: `%${safeRate(summaryStats.overallAttendanceRate)}`, accent: attendanceColor(summaryStats.overallAttendanceRate ?? 0) },
    { label: 'Riskli Öğrenci', value: summaryStats.totalStudentsAtRisk, accent: summaryStats.totalStudentsAtRisk > 0 ? MTU.error : MTU.success },
    { label: 'Aktif Ders', value: summaryStats.totalCourses, accent: MTU.gold },
    { label: 'Fakülte Sayısı', value: summaryStats.totalFaculties, accent: MTU.orange },
  ]);

  if (faculties.length > 0) {
    const chartItems = faculties
      .sort((a, b) => b.attendanceRate - a.attendanceRate)
      .map(f => ({
        label: safeFacultyName(f),
        value: f.attendanceRate,
        color: attendanceColor(f.attendanceRate),
      }));
    y = drawHorizontalBarChart(doc, y + 2, chartItems, 'Fakülte Katılım Karşılaştırması');
  }

  if (faculties.length > 0) {
    y = checkPageBreak(doc, 30, y);
    y = addSectionDivider(doc, 'Fakülte Özet Tablosu', y);

    autoTable(doc, {
      startY: y,
      head: [['#', 'Fakülte', 'Dekan', 'Bölüm', 'Ders', 'Öğretmen', 'Öğrenci', 'Oturum', 'Katılım', 'Riskli']],
      body: faculties.map((f, i) => [
        i + 1,
        safeFacultyName(f),
        f.deanName || '-',
        f.departmentCount,
        f.courseCount,
        f.teacherCount,
        f.studentCount,
        f.totalSessions,
        `%${safeRate(f.attendanceRate)}`,
        f.studentsAtRisk,
      ]),
      ...premiumTableDefaults(),
      styles: { ...premiumTableDefaults().styles, fontSize: 8 },
      columnStyles: {
        0: { cellWidth: 8, halign: 'center' },
        1: { cellWidth: 'auto' },
        2: { cellWidth: 28 },
        3: { cellWidth: 14, halign: 'center' },
        4: { cellWidth: 14, halign: 'center' },
        5: { cellWidth: 18, halign: 'center' },
        6: { cellWidth: 18, halign: 'center' },
        7: { cellWidth: 16, halign: 'center' },
        8: { cellWidth: 18, halign: 'center' },
        9: { cellWidth: 16, halign: 'center' },
      },
      didDrawCell: (cellData: any) => {
        attendanceCellHook(8)(cellData);
        if (cellData.column.index === 9 && cellData.section === 'body') {
          const val = Number(cellData.cell.raw);
          if (val > 0) {
            cellData.cell.styles.textColor = MTU.error;
            cellData.cell.styles.fontStyle = 'bold';
          }
        }
      },
    });
  }

  if (coursesReport.length > 0) {
    const tableY = (doc as any).lastAutoTable?.finalY ?? y + 10;
    const needsNewPage = tableY > doc.internal.pageSize.height - 50;
    if (needsNewPage) doc.addPage();
    const startY2 = needsNewPage ? 14 : tableY + 6;

    const sectionY = addSectionDivider(doc, 'Ders Katılım Tablosu', startY2);

    autoTable(doc, {
      startY: sectionY,
      head: [['#', 'Kod', 'Ders Adı', 'Öğretmen', 'Bölüm', 'Tür', 'Öğrenci', 'Oturum', 'Katılım', 'Riskli']],
      body: coursesReport.slice(0, 20).map((c, i) => [
        i + 1,
        c.courseCode,
        c.courseName,
        c.teacherName,
        c.departmentName,
        translateSessionType(c.courseType),
        c.studentCount,
        c.totalSessions,
        `%${safeRate(c.attendanceRate)}`,
        c.studentsAtRisk,
      ]),
      ...premiumTableDefaults(),
      styles: { ...premiumTableDefaults().styles, fontSize: 7.5 },
      columnStyles: {
        0: { cellWidth: 8, halign: 'center' },
        1: { cellWidth: 18 },
        2: { cellWidth: 'auto' },
        3: { cellWidth: 28 },
        4: { cellWidth: 26 },
        5: { cellWidth: 18 },
        6: { cellWidth: 16, halign: 'center' },
        7: { cellWidth: 16, halign: 'center' },
        8: { cellWidth: 18, halign: 'center' },
        9: { cellWidth: 14, halign: 'center' },
      },
      didDrawCell: (cellData: any) => {
        attendanceCellHook(8)(cellData);
        if (cellData.column.index === 9 && cellData.section === 'body') {
          const val = Number(cellData.cell.raw);
          if (val > 0) {
            cellData.cell.styles.textColor = MTU.error;
            cellData.cell.styles.fontStyle = 'bold';
          }
        }
      },
    });
  }

  addPremiumFooter(doc);
  const dateStr = new Date().toLocaleDateString('tr-TR').replace(/\./g, '-');
  doc.save(`Universite_Genel_Ozet_${dateStr}.pdf`);
}

// ═══════════════════════════════════════════════════════════════
// FAKÜLTE RAPORU PDF (AlfaAdmin — Rektör)
// ═══════════════════════════════════════════════════════════════

export async function exportGlobalFacultyPDF(data: {
  faculties: FacultyAttendanceSummary[];
}): Promise<void> {
  const doc = new jsPDF('p', 'mm', 'a4');
  registerFont(doc);
  const logo = await loadLogo();
  const { faculties } = data;

  const avgRate = faculties.length > 0
    ? faculties.reduce((s, f) => s + f.attendanceRate, 0) / faculties.length : 0;
  const totalRisk = faculties.reduce((s, f) => s + f.studentsAtRisk, 0);

  let y = addPremiumHeader(doc, {
    title: 'Fakülte Katılım Raporu',
    subtitle: `${faculties.length} fakülte`,
    generatedBy: 'Rektör',
    logo,
  });

  y = addPremiumCards(doc, y + 2, [
    { label: 'Toplam Fakülte', value: faculties.length, accent: MTU.navy },
    { label: 'Ortalama Katılım', value: `%${safeRate(avgRate)}`, accent: attendanceColor(avgRate) },
    { label: 'Toplam Riskli', value: totalRisk, accent: totalRisk > 0 ? MTU.error : MTU.success },
  ]);

  if (faculties.length > 0) {
    const sorted = [...faculties].sort((a, b) => b.attendanceRate - a.attendanceRate);
    y = drawHorizontalBarChart(doc, y + 2, sorted.map(f => ({
      label: safeFacultyName(f),
      value: f.attendanceRate,
      color: attendanceColor(f.attendanceRate),
    })), 'Fakülte Katılım Karşılaştırması');
  }

  y = checkPageBreak(doc, 30, y);
  y = addSectionDivider(doc, 'Fakülte Detay Tablosu', y);

  autoTable(doc, {
    startY: y,
    head: [['#', 'Fakülte', 'Kod', 'Dekan', 'Bölüm', 'Ders', 'Öğrt.', 'Öğrenci', 'Oturum', 'Katılım', 'Riskli', 'Dersten Kaldı', 'Devam']],
    body: faculties.map((f, i) => [
      i + 1,
      safeFacultyName(f),
      f.facultyCode || '-',
      f.deanName || '-',
      f.departmentCount,
      f.courseCount,
      f.teacherCount,
      f.studentCount,
      f.totalSessions,
      `%${safeRate(f.attendanceRate)}`,
      f.studentsAtRisk,
      f.studentsExceeded,
      f.studentsContinuing,
    ]),
    ...premiumTableDefaults(),
    styles: { ...premiumTableDefaults().styles, fontSize: 6.5, cellPadding: 2 },
    columnStyles: {
      0: { cellWidth: 6, halign: 'center' },
      1: { cellWidth: 'auto' },
      2: { cellWidth: 10 },
      3: { cellWidth: 20 },
      4: { cellWidth: 10, halign: 'center' },
      5: { cellWidth: 10, halign: 'center' },
      6: { cellWidth: 10, halign: 'center' },
      7: { cellWidth: 14, halign: 'center' },
      8: { cellWidth: 12, halign: 'center' },
      9: { cellWidth: 14, halign: 'center' },
      10: { cellWidth: 12, halign: 'center' },
      11: { cellWidth: 10, halign: 'center' },
      12: { cellWidth: 12, halign: 'center' },
    },
    didDrawCell: (cellData: any) => {
      attendanceCellHook(9)(cellData);
      if ((cellData.column.index === 10 || cellData.column.index === 11) && cellData.section === 'body') {
        const val = Number(cellData.cell.raw);
        if (val > 0) {
          cellData.cell.styles.textColor = MTU.error;
          cellData.cell.styles.fontStyle = 'bold';
        }
      }
    },
  });

  addPremiumFooter(doc);
  const dateStr = new Date().toLocaleDateString('tr-TR').replace(/\./g, '-');
  doc.save(`Fakulte_Raporu_${dateStr}.pdf`);
}

// ═══════════════════════════════════════════════════════════════
// DERS RAPORU PDF (AlfaAdmin — Rektör)
// ═══════════════════════════════════════════════════════════════

export async function exportGlobalCoursePDF(data: {
  summaryStats: AttendanceSummaryStats;
  coursesReport: FacultyCourseAttendance[];
}): Promise<void> {
  const doc = new jsPDF('l', 'mm', 'a4');
  registerFont(doc);
  const logo = await loadLogo();
  const { coursesReport } = data;

  const totalRisk = coursesReport.reduce((s, c) => s + c.studentsAtRisk, 0);
  const totalSessions = coursesReport.reduce((s, c) => s + c.totalSessions, 0);
  const avgRate = coursesReport.length > 0
    ? coursesReport.reduce((s, c) => s + c.attendanceRate, 0) / coursesReport.length : 0;

  let y = addPremiumHeader(doc, {
    title: 'Ders Katılım Raporu',
    subtitle: `${coursesReport.length} ders`,
    generatedBy: 'Rektör',
    logo,
  });

  y = addPremiumCards(doc, y + 2, [
    { label: 'Toplam Ders', value: coursesReport.length, accent: MTU.navy },
    { label: 'Ortalama Katılım', value: `%${safeRate(avgRate)}`, accent: attendanceColor(avgRate) },
    { label: 'Toplam Riskli', value: totalRisk, accent: totalRisk > 0 ? MTU.error : MTU.success },
    { label: 'Toplam Oturum', value: totalSessions, accent: MTU.turquoise },
  ]);

  const sorted = [...coursesReport].filter(c => c.totalSessions > 0);
  const topCourses = sorted.sort((a, b) => b.attendanceRate - a.attendanceRate).slice(0, 10);
  if (topCourses.length > 0) {
    y = drawHorizontalBarChart(doc, y + 2, topCourses.map(c => ({
      label: `${c.courseCode} - ${c.courseName}`,
      value: c.attendanceRate,
      color: attendanceColor(c.attendanceRate),
    })), 'En Yüksek Katılımlı Dersler');
  }

  const bottomCourses = [...sorted].sort((a, b) => a.attendanceRate - b.attendanceRate).slice(0, 10);
  if (bottomCourses.length > 0 && (bottomCourses[0]?.attendanceRate ?? 100) < 80) {
    y = drawHorizontalBarChart(doc, y + 2, bottomCourses.map(c => ({
      label: `${c.courseCode} - ${c.courseName}`,
      value: c.attendanceRate,
      color: attendanceColor(c.attendanceRate),
    })), 'En Düşük Katılımlı Dersler');
  }

  y = checkPageBreak(doc, 30, y);
  y = addSectionDivider(doc, 'Ders Detay Tablosu', y);

  autoTable(doc, {
    startY: y,
    head: [['#', 'Ders Kodu', 'Ders Adı', 'Tür', 'Öğretmen', 'Bölüm', 'Öğrenci', 'Oturum', 'Katılım', 'Riskli', 'Son Oturum']],
    body: coursesReport.map((c, i) => [
      i + 1,
      c.courseCode,
      c.courseName,
      translateSessionType(c.courseType),
      c.teacherName,
      c.departmentName,
      c.studentCount,
      c.totalSessions,
      `%${safeRate(c.attendanceRate)}`,
      c.studentsAtRisk,
      c.lastSessionDate ? new Date(c.lastSessionDate).toLocaleDateString('tr-TR') : '-',
    ]),
    ...premiumTableDefaults(),
    styles: { ...premiumTableDefaults().styles, fontSize: 7.5 },
    columnStyles: {
      0: { cellWidth: 8, halign: 'center' },
      1: { cellWidth: 22 },
      2: { cellWidth: 'auto' },
      3: { cellWidth: 22 },
      4: { cellWidth: 32 },
      5: { cellWidth: 30 },
      6: { cellWidth: 16, halign: 'center' },
      7: { cellWidth: 16, halign: 'center' },
      8: { cellWidth: 18, halign: 'center' },
      9: { cellWidth: 16, halign: 'center' },
      10: { cellWidth: 22, halign: 'center' },
    },
    didDrawCell: (cellData: any) => {
      attendanceCellHook(8)(cellData);
      if (cellData.column.index === 9 && cellData.section === 'body') {
        const val = Number(cellData.cell.raw);
        if (val > 0) {
          cellData.cell.styles.textColor = MTU.error;
          cellData.cell.styles.fontStyle = 'bold';
        }
      }
    },
  });

  addPremiumFooter(doc);
  const dateStr = new Date().toLocaleDateString('tr-TR').replace(/\./g, '-');
  doc.save(`Ders_Raporu_${dateStr}.pdf`);
}

// ═══════════════════════════════════════════════════════════════
// DEVAMSIZLIK ÖZETİ PDF (AlfaAdmin — Rektör)
// ═══════════════════════════════════════════════════════════════

export async function exportGlobalRiskPDF(data: {
  faculties: FacultyAttendanceSummary[];
  studentsAtRisk: StudentAtRiskDetail[];
}): Promise<void> {
  const doc = new jsPDF('p', 'mm', 'a4');
  registerFont(doc);
  const logo = await loadLogo();
  const { faculties, studentsAtRisk } = data;

  const totalStudents = faculties.reduce((s, f) => s + f.studentCount, 0);
  const totalRisk = studentsAtRisk.length;
  const riskRate = totalStudents > 0 ? (totalRisk / totalStudents) * 100 : 0;
  const affectedFaculties = faculties.filter(f => f.studentsAtRisk > 0).length;

  let y = addPremiumHeader(doc, {
    title: 'Fakülte Risk Özeti',
    subtitle: `${totalRisk} riskli öğrenci`,
    generatedBy: 'Rektör',
    logo,
  });

  y = addPremiumCards(doc, y + 2, [
    { label: 'Toplam Riskli', value: totalRisk, accent: totalRisk > 0 ? MTU.error : MTU.success },
    { label: 'Risk Oranı', value: `%${riskRate.toFixed(1)}`, accent: attendanceColor(100 - riskRate) },
    { label: 'Etkilenen Fakülte', value: affectedFaculties, accent: MTU.orange },
  ]);

  const riskFaculties = faculties.filter(f => f.studentCount > 0);
  if (riskFaculties.length > 0) {
    y = drawHorizontalBarChart(doc, y + 2, riskFaculties.map(f => ({
      label: safeFacultyName(f),
      value: f.studentCount > 0 ? (f.studentsAtRisk / f.studentCount) * 100 : 0,
      color: MTU.error,
    })), 'Fakülte Risk Oranı Karşılaştırması (%)');
  }

  y = checkPageBreak(doc, 30, y);
  y = addSectionDivider(doc, 'Fakülte Risk Tablosu', y);

  autoTable(doc, {
    startY: y,
    head: [['#', 'Fakülte', 'Dekan', 'Toplam Öğrenci', 'Riskli', 'Dersten Kaldı', 'Devam Eden', 'Risk Oranı (%)']],
    body: faculties.map((f, i) => [
      i + 1,
      safeFacultyName(f),
      f.deanName || '-',
      f.studentCount,
      f.studentsAtRisk,
      f.studentsExceeded,
      f.studentsContinuing,
      f.studentCount > 0 ? `%${((f.studentsAtRisk / f.studentCount) * 100).toFixed(1)}` : '%0',
    ]),
    ...premiumTableDefaults(),
    columnStyles: {
      0: { cellWidth: 8, halign: 'center' },
      1: { cellWidth: 'auto' },
      2: { cellWidth: 30 },
      3: { cellWidth: 25, halign: 'center' },
      4: { cellWidth: 20, halign: 'center' },
      5: { cellWidth: 16, halign: 'center' },
      6: { cellWidth: 22, halign: 'center' },
      7: { cellWidth: 25, halign: 'center' },
    },
    didDrawCell: (cellData: any) => {
      if ((cellData.column.index === 4 || cellData.column.index === 5) && cellData.section === 'body') {
        const val = Number(cellData.cell.raw);
        if (val > 0) {
          cellData.cell.styles.textColor = MTU.error;
          cellData.cell.styles.fontStyle = 'bold';
        }
      }
      if (cellData.column.index === 7 && cellData.section === 'body') {
        const raw = String(cellData.cell.raw);
        const num = parseFloat(raw.replace('%', ''));
        if (!isNaN(num) && num > 10) {
          cellData.cell.styles.textColor = MTU.error;
          cellData.cell.styles.fontStyle = 'bold';
        } else if (!isNaN(num) && num > 5) {
          cellData.cell.styles.textColor = MTU.warning;
          cellData.cell.styles.fontStyle = 'bold';
        }
      }
    },
  });

  if (studentsAtRisk.length > 0) {
    const detailY = (doc as any).lastAutoTable?.finalY ?? y + 30;
    const startY2 = checkPageBreak(doc, 30, detailY + 6);
    const sectionY = addSectionDivider(doc, 'Riskli Öğrenci Detay Tablosu', startY2);

    autoTable(doc, {
      startY: sectionY,
      head: [['#', 'Öğr. No', 'Ad Soyad', 'Bölüm', 'Ders Kodu', 'Ders Adı', 'Tür', 'Toplam', 'Katıldığı', 'Kalan', 'Katılım', 'Seviye']],
      body: studentsAtRisk.map((s, i) => [
        i + 1,
        s.studentNumber,
        s.studentName,
        s.departmentName,
        s.courseCode,
        s.courseName,
        translateSessionType(s.sessionType),
        s.totalSessions,
        s.attendedSessions,
        s.remainingAbsences,
        `%${safeRate(s.attendanceRate)}`,
        translateRiskLevel(s.riskLevel),
      ]),
      ...premiumTableDefaults(),
      styles: { ...premiumTableDefaults().styles, fontSize: 6.5, cellPadding: 2 },
      columnStyles: {
        0: { cellWidth: 6, halign: 'center' },
        1: { cellWidth: 16 },
        2: { cellWidth: 'auto' },
        3: { cellWidth: 20 },
        4: { cellWidth: 14 },
        5: { cellWidth: 'auto' },
        6: { cellWidth: 14 },
        7: { cellWidth: 12, halign: 'center' },
        8: { cellWidth: 14, halign: 'center' },
        9: { cellWidth: 10, halign: 'center' },
        10: { cellWidth: 14, halign: 'center' },
        11: { cellWidth: 14, halign: 'center' },
      },
      didDrawCell: (cellData: any) => {
        attendanceCellHook(10)(cellData);
        if (cellData.column.index === 11 && cellData.section === 'body') {
          const text = String(cellData.cell.raw);
          if (text === 'Kritik') {
            cellData.cell.styles.textColor = MTU.error;
            cellData.cell.styles.fontStyle = 'bold';
          } else if (text === 'Yüksek') {
            cellData.cell.styles.textColor = MTU.orange;
            cellData.cell.styles.fontStyle = 'bold';
          } else if (text === 'Orta') {
            cellData.cell.styles.textColor = MTU.warning;
          }
        }
        if (cellData.column.index === 9 && cellData.section === 'body') {
          const val = Number(cellData.cell.raw);
          if (val <= 1) {
            cellData.cell.styles.textColor = MTU.error;
            cellData.cell.styles.fontStyle = 'bold';
          } else if (val <= 3) {
            cellData.cell.styles.textColor = MTU.warning;
            cellData.cell.styles.fontStyle = 'bold';
          }
        }
      },
    });
  }

  addPremiumFooter(doc);
  const dateStr = new Date().toLocaleDateString('tr-TR').replace(/\./g, '-');
  doc.save(`Fakulte_Risk_Ozeti_${dateStr}.pdf`);
}
