// ═══════════════════════════════════════════════════════════════
// PDF FACULTY — SuperAdmin fakülte tam kapsamlı raporu
// Hiyerarşi: Fakülte → Bölümler → Dersler → Oturumlar
// ═══════════════════════════════════════════════════════════════

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { FacultyCompleteReport } from '@/types/report.types';
import type { StudentAtRiskDetail } from '@/types/report.types';
import {
  MTU, attendanceColor, registerFont, safeRate, loadLogo, setTextStyle,
  addPremiumHeader, addSectionDivider, addPremiumCards, addPremiumFooter,
  premiumTableDefaults, attendanceCellHook, checkPageBreak,
  drawHorizontalBarChart,
} from './pdfCore';

export async function exportFacultyCompleteReportPDF(
  report: FacultyCompleteReport,
  studentsAtRisk: StudentAtRiskDetail[],
): Promise<void> {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  registerFont(doc);
  const logo = await loadLogo();

  // ═══════════════════════════════════════════
  // SAYFA 1: FAKÜLTE GENEL ÖZETİ
  // ═══════════════════════════════════════════

  let y = addPremiumHeader(doc, {
    title: 'Fakülte Tam Kapsamlı Yoklama Raporu',
    subtitle: report.facultyName,
    logo,
  });

  y = addPremiumCards(doc, y, [
    { label: 'Toplam Bölüm', value: report.totalDepartments, accent: MTU.navy },
    { label: 'Toplam Ders', value: report.totalCourses, accent: MTU.turquoise },
    { label: 'Toplam Öğrenci', value: report.totalStudents, accent: MTU.success },
    { label: 'Toplam Öğretmen', value: report.totalTeachers, accent: MTU.gold },
    { label: 'Toplam Oturum', value: report.totalSessions, accent: MTU.orange },
    { label: 'Genel Katılım', value: `%${report.overallAttendanceRate}`, accent: attendanceColor(report.overallAttendanceRate) },
    { label: 'Riskli Öğrenci', value: report.totalStudentsAtRisk, accent: MTU.error },
  ]);

  y += 2;

  if (report.departments.length > 0) {
    const chartItems = report.departments.map((d) => ({
      label: d.departmentName,
      value: d.attendanceRate,
      color: attendanceColor(d.attendanceRate),
    }));
    y = drawHorizontalBarChart(doc, y, chartItems, 'Bölüm Katılım Oranları');
  }

  y = checkPageBreak(doc, 30, y);
  y = addSectionDivider(doc, 'Bölüm Özet Tablosu', y);

  const deptTableData = report.departments.map((d, i) => [
    i + 1,
    d.departmentName,
    d.departmentCode,
    d.courseCount,
    d.studentCount,
    d.teacherCount,
    d.totalSessions,
    `%${d.attendanceRate}`,
    d.studentsAtRisk,
  ]);

  autoTable(doc, {
    startY: y,
    head: [['#', 'Bölüm', 'Kod', 'Ders', 'Öğrenci', 'Öğretmen', 'Oturum', 'Katılım', 'Risk']],
    body: deptTableData,
    ...premiumTableDefaults(),
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 'auto' },
      2: { cellWidth: 22, halign: 'center' },
      3: { cellWidth: 18, halign: 'center' },
      4: { cellWidth: 22, halign: 'center' },
      5: { cellWidth: 22, halign: 'center' },
      6: { cellWidth: 20, halign: 'center' },
      7: { cellWidth: 22, halign: 'center' },
      8: { cellWidth: 16, halign: 'center' },
    },
    didDrawCell: (cellData: any) => {
      attendanceCellHook(7)(cellData);
      if (cellData.column.index === 8 && cellData.section === 'body') {
        const val = Number(cellData.cell.raw);
        if (val > 0) {
          cellData.cell.styles.textColor = MTU.error;
          cellData.cell.styles.fontStyle = 'bold';
        }
      }
    },
  });

  // ═══════════════════════════════════════════
  // HER BÖLÜM İÇİN DETAY SAYFALARI
  // ═══════════════════════════════════════════

  for (const dept of report.departments) {
    doc.addPage();
    y = 14;

    y = addSectionDivider(doc, `${dept.departmentName} Bölümü Detayları`, y);

    y = addPremiumCards(doc, y, [
      { label: 'Ders Sayısı', value: dept.courseCount, accent: MTU.turquoise },
      { label: 'Öğrenci', value: dept.studentCount, accent: MTU.navy },
      { label: 'Öğretmen', value: dept.teacherCount, accent: MTU.gold },
      { label: 'Oturum', value: dept.totalSessions, accent: MTU.orange },
      { label: 'Katılım', value: `%${dept.attendanceRate}`, accent: attendanceColor(dept.attendanceRate) },
      { label: 'Riskli', value: dept.studentsAtRisk, accent: MTU.error },
    ]);

    if (dept.courses.length > 0) {
      const courseChartItems = dept.courses.map((c) => ({
        label: `${c.courseCode} - ${c.courseName}`,
        value: c.attendanceRate,
        color: attendanceColor(c.attendanceRate),
      }));
      y = drawHorizontalBarChart(doc, y, courseChartItems.slice(0, 12), 'Ders Katılım Oranları');
    }

    y = checkPageBreak(doc, 25, y);

    const courseTableData = dept.courses.map((c, i) => [
      i + 1,
      c.courseCode,
      c.courseName.length > 28 ? c.courseName.substring(0, 28) + '...' : c.courseName,
      c.courseType,
      c.teacherName.length > 20 ? c.teacherName.substring(0, 20) + '...' : c.teacherName,
      c.studentCount,
      c.totalSessions,
      c.lastSessionDate ? new Date(c.lastSessionDate).toLocaleDateString('tr-TR') : '-',
      `%${c.attendanceRate}`,
      c.studentsAtRisk,
    ]);

    autoTable(doc, {
      startY: y,
      head: [['#', 'Kod', 'Ders Adı', 'Tür', 'Öğretmen', 'Öğrenci', 'Oturum', 'Son Oturum', 'Katılım', 'Risk']],
      body: courseTableData,
      ...premiumTableDefaults(),
      styles: { ...premiumTableDefaults().styles, fontSize: 7.5 },
      columnStyles: {
        0: { cellWidth: 8, halign: 'center' },
        1: { cellWidth: 22 },
        2: { cellWidth: 'auto' },
        3: { cellWidth: 22 },
        4: { cellWidth: 35 },
        5: { cellWidth: 18, halign: 'center' },
        6: { cellWidth: 18, halign: 'center' },
        7: { cellWidth: 24, halign: 'center' },
        8: { cellWidth: 20, halign: 'center' },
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

    y = (doc as any).lastAutoTable?.finalY ?? y + 30;
    y += 6;

    for (const course of dept.courses) {
      if (course.sessions.length === 0) continue;

      const sessionTableHeight = 12 + course.sessions.length * 7;
      y = checkPageBreak(doc, Math.min(sessionTableHeight, 60), y);

      setTextStyle(doc, 8.5, MTU.turquoise);
      doc.text(`${course.courseCode} - ${course.courseName} (${course.sessions.length} oturum)`, 18, y);
      y += 4;

      const sessionData = course.sessions.map((s, i) => [
        i + 1,
        new Date(s.sessionDate).toLocaleDateString('tr-TR'),
        `${s.startTime} - ${s.endTime}`,
        s.sessionType,
        s.classroomName,
        s.enrolledStudents,
        s.attendedStudents,
        `%${s.attendanceRate}`,
      ]);

      autoTable(doc, {
        startY: y,
        head: [['#', 'Tarih', 'Saat', 'Tür', 'Sınıf', 'Kayıtlı', 'Katılan', 'Katılım']],
        body: sessionData,
        ...premiumTableDefaults(),
        styles: { ...premiumTableDefaults().styles, fontSize: 7, cellPadding: 2 },
        headStyles: {
          ...premiumTableDefaults().headStyles,
          fillColor: MTU.turquoise,
          fontSize: 7,
        },
        margin: { left: 18, right: 18 },
        columnStyles: {
          0: { cellWidth: 8, halign: 'center' },
          1: { cellWidth: 24, halign: 'center' },
          2: { cellWidth: 28, halign: 'center' },
          3: { cellWidth: 24, halign: 'center' },
          4: { cellWidth: 'auto' },
          5: { cellWidth: 20, halign: 'center' },
          6: { cellWidth: 20, halign: 'center' },
          7: { cellWidth: 20, halign: 'center' },
        },
        didDrawCell: attendanceCellHook(7),
      });

      y = (doc as any).lastAutoTable?.finalY ?? y + 20;
      y += 6;
    }
  }

  // ═══════════════════════════════════════════
  // RİSK ANALİZİ SAYFALARI
  // ═══════════════════════════════════════════

  if (studentsAtRisk.length > 0) {
    doc.addPage();
    y = 14;
    y = addSectionDivider(doc, 'Risk Analizi - Devamsızlık Limiti Yaklaşan Öğrenciler', y);

    const riskByDept = report.departments
      .filter(d => d.studentsAtRisk > 0)
      .map(d => ({
        label: d.departmentName,
        value: d.studentCount > 0 ? (d.studentsAtRisk / d.studentCount) * 100 : 0,
        color: MTU.error as [number, number, number],
      }));

    if (riskByDept.length > 0) {
      y = drawHorizontalBarChart(doc, y, riskByDept, 'Bölüm Bazlı Risk Oranları');
    }

    y = checkPageBreak(doc, 25, y);

    const riskTableData = studentsAtRisk.map((s, i) => [
      i + 1,
      s.studentNumber,
      s.studentName,
      s.departmentName,
      `${s.courseCode} - ${s.courseName}`,
      s.sessionType === 'Theoretical' ? 'Teorik' : 'Uygulamalı',
      s.totalSessions,
      s.attendedSessions,
      s.remainingAbsences,
      `%${safeRate(s.attendanceRate)}`,
      s.riskLevel === 'Critical' ? 'Kritik' : s.riskLevel === 'High' ? 'Yüksek' : s.riskLevel === 'Medium' ? 'Orta' : 'Düşük',
    ]);

    autoTable(doc, {
      startY: y,
      head: [['#', 'Öğrenci No', 'Ad Soyad', 'Bölüm', 'Ders', 'Tür', 'Toplam', 'Katılan', 'Kalan', 'Katılım', 'Risk']],
      body: riskTableData,
      ...premiumTableDefaults(),
      styles: { ...premiumTableDefaults().styles, fontSize: 7 },
      columnStyles: {
        0: { cellWidth: 8, halign: 'center' },
        1: { cellWidth: 22 },
        2: { cellWidth: 30 },
        3: { cellWidth: 30 },
        4: { cellWidth: 'auto' },
        5: { cellWidth: 22, halign: 'center' },
        6: { cellWidth: 16, halign: 'center' },
        7: { cellWidth: 16, halign: 'center' },
        8: { cellWidth: 14, halign: 'center' },
        9: { cellWidth: 18, halign: 'center' },
        10: { cellWidth: 18, halign: 'center' },
      },
      didDrawCell: (cellData: any) => {
        attendanceCellHook(9)(cellData);
        if (cellData.column.index === 10 && cellData.section === 'body') {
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
        if (cellData.column.index === 8 && cellData.section === 'body') {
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
  doc.save(`MTU_Fakulte_Tam_Rapor_${dateStr}.pdf`);
}
