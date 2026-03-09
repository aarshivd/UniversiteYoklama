// ═══════════════════════════════════════════════════════════════
// PDF TEACHER — Öğretmen düzeyinde PDF exportları
// Oturum yoklama, öğrenci raporu, ders raporu, dashboard özet
// ═══════════════════════════════════════════════════════════════

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  MTU, attendanceColor, registerFont, safeRate, loadLogo,
  addPremiumHeader, addPremiumCards, addPremiumFooter, addSectionDivider,
  premiumTableDefaults, attendanceCellHook,
} from './pdfCore';

// ═══════════════════════════════════════════════════════════════
// SESSION ATTENDANCE EXPORT (Oturum Yoklama)
// ═══════════════════════════════════════════════════════════════

interface SessionAttendanceData {
  sessionId: number;
  courseName: string;
  courseCode: string;
  sessionDate: string;
  startTime: string;
  endTime: string;
  attendanceStartTime: string | null;
  attendanceEndTime: string | null;
  sessionType: string;
  classroomName: string;
  buildingName: string;
  teacherName: string;
  enrolledStudentsCount: number;
  attendedStudentsCount: number;
  attendanceRate: number;
  studentAttendances: StudentAttendanceData[];
}

interface StudentAttendanceData {
  studentId: number;
  studentNumber: string;
  studentName: string;
  isPresent: boolean;
  attendanceTime: string | null;
  isLocationValid: boolean;
  distanceFromClassroom: number | null;
  attendanceStatus: string;
  isExcused: boolean;
  excuseReason: string | null;
  attemptCount: number;
  lastAttemptTime: string | null;
  lastFailureReason: string | null;
}

export const exportSessionAttendanceToPDF = async (data: SessionAttendanceData) => {
  const doc = new jsPDF('l', 'mm', 'a4');
  registerFont(doc);
  const logo = await loadLogo();

  const sessionDate = new Date(data.sessionDate).toLocaleDateString('tr-TR');

  const startY = addPremiumHeader(doc, {
    title: 'Oturum Yoklama Raporu',
    subtitle: `${data.courseName} (${data.courseCode})`,
    generatedBy: data.teacherName,
    logo,
  });

  const sessionInfo = [
    ['Oturum Tarihi:', sessionDate],
    ['Saat:', `${data.startTime} - ${data.endTime}`],
    ['Oturum Türü:', data.sessionType === 'Theoretical' ? 'Teorik' : 'Uygulamalı'],
    ['Sınıf:', `${data.classroomName} (${data.buildingName})`],
    ['Yoklama Süresi:',
      data.attendanceStartTime && data.attendanceEndTime
        ? `${new Date(data.attendanceStartTime).toLocaleTimeString('tr-TR')} - ${new Date(data.attendanceEndTime).toLocaleTimeString('tr-TR')}`
        : 'Başlatılmadı'
    ],
  ];

  autoTable(doc, {
    startY,
    head: [],
    body: sessionInfo,
    theme: 'plain',
    styles: { font: 'Roboto', fontSize: 9, cellPadding: 1.5 },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 40, textColor: MTU.navy },
      1: { cellWidth: 'auto' },
    },
  });

  const cardsY = addPremiumCards(doc, (doc as any).lastAutoTable.finalY + 4, [
    { label: 'Kayıtlı Öğrenci', value: data.enrolledStudentsCount, accent: MTU.navy },
    { label: 'Katılan Öğrenci', value: data.attendedStudentsCount, accent: MTU.success },
    { label: 'Katılım Oranı', value: `%${safeRate(data.attendanceRate)}`, accent: attendanceColor(data.attendanceRate ?? 0) },
  ]);

  const studentsWithDist = data.studentAttendances.filter(s => s.distanceFromClassroom !== null);
  if (studentsWithDist.length > 0) {
    const avg = studentsWithDist.reduce((s, x) => s + (x.distanceFromClassroom || 0), 0) / studentsWithDist.length;
    const max = Math.max(...studentsWithDist.map(s => s.distanceFromClassroom || 0));
    const min = Math.min(...studentsWithDist.map(s => s.distanceFromClassroom || 0));

    autoTable(doc, {
      startY: cardsY + 2,
      head: [['Mesafe İstatistikleri', '']],
      body: [
        ['Mesafe Bilgisi Olan:', `${studentsWithDist.length} öğrenci`],
        ['Ortalama Mesafe:', `${avg.toFixed(1)}m`],
        ['En Yakın:', `${min.toFixed(0)}m`],
        ['En Uzak:', `${max.toFixed(0)}m`],
      ],
      theme: 'plain',
      styles: { font: 'Roboto', fontSize: 9, cellPadding: 1.5 },
      headStyles: { fillColor: MTU.turquoise, textColor: 255, fontStyle: 'bold', fontSize: 10 },
      columnStyles: {
        0: { fontStyle: 'bold', cellWidth: 40 },
        1: { cellWidth: 'auto' },
      },
    });
  }

  const tableData = data.studentAttendances.map((s, i) => [
    (i + 1).toString(),
    s.studentNumber,
    s.studentName,
    s.attendanceStatus,
    s.attendanceTime ? new Date(s.attendanceTime).toLocaleTimeString('tr-TR') : '-',
    s.distanceFromClassroom !== null
      ? `${s.distanceFromClassroom.toFixed(0)}m${s.isLocationValid ? ' ✓' : ' !'}`
      : '-',
    s.attemptCount.toString(),
    s.isExcused ? 'Evet' : 'Hayır',
    s.lastFailureReason || '-',
  ]);

  const tableStartY = studentsWithDist.length > 0
    ? (doc as any).lastAutoTable.finalY + 6
    : cardsY + 4;

  autoTable(doc, {
    startY: tableStartY,
    head: [['#', 'Öğrenci No', 'Ad Soyad', 'Durum', 'Saat', 'Mesafe', 'Deneme', 'Mazeret', 'Not']],
    body: tableData,
    ...premiumTableDefaults(),
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 25 },
      2: { cellWidth: 45 },
      3: { cellWidth: 28, halign: 'center' },
      4: { cellWidth: 25, halign: 'center' },
      5: { cellWidth: 22, halign: 'center' },
      6: { cellWidth: 18, halign: 'center' },
      7: { cellWidth: 20, halign: 'center' },
      8: { cellWidth: 'auto' },
    },
    didDrawCell: (data: any) => {
      if (data.column.index === 3 && data.section === 'body') {
        const status = data.cell.raw;
        if (status === 'Katıldı') {
          data.cell.styles.textColor = MTU.success;
          data.cell.styles.fontStyle = 'bold';
        } else if (status === 'Sınıf Dışında') {
          data.cell.styles.textColor = MTU.warning;
        } else if (status === 'Katılmadı') {
          data.cell.styles.textColor = MTU.error;
        }
      }
      if (data.column.index === 5 && data.section === 'body') {
        const txt = data.cell.raw as string;
        if (txt !== '-') {
          const d = parseInt(txt);
          if (txt.includes('✓')) {
            data.cell.styles.textColor = MTU.success;
            data.cell.styles.fontStyle = 'bold';
            if (d <= 25) data.cell.styles.fillColor = [200, 230, 201];
          } else if (txt.includes('!')) {
            data.cell.styles.textColor = d > 100 ? MTU.error : MTU.warning;
            data.cell.styles.fillColor = d > 100 ? [255, 205, 210] : [255, 224, 178];
            data.cell.styles.fontStyle = 'bold';
          }
        }
      }
    },
  });

  addPremiumFooter(doc);

  const fileName = `Yoklama_${data.courseCode}_${sessionDate.replace(/\./g, '-')}.pdf`;
  doc.save(fileName);
};

// ═══════════════════════════════════════════════════════════════
// STUDENT REPORT EXPORT (Öğrenci Raporu)
// ═══════════════════════════════════════════════════════════════

export interface StudentAttendanceReportDto {
  studentId: number;
  studentName: string;
  studentNumber: string;
  courses: Array<{
    courseId: number;
    courseName: string;
    courseCode: string;
    attendancePercentage: number;
    totalSessions: number;
    attendedSessions: number;
    status: 'Başarılı' | 'Devamsız' | 'Risk';
  }>;
}

export async function exportStudentReportPDF(data: StudentAttendanceReportDto): Promise<void> {
  const doc = new jsPDF('p', 'mm', 'a4');
  registerFont(doc);
  const logo = await loadLogo();

  const startY = addPremiumHeader(doc, {
    title: 'Öğrenci Yoklama Raporu',
    subtitle: `${data.studentName} — ${data.studentNumber}`,
    logo,
  });

  const total = data.courses.length;
  const avg = total > 0 ? data.courses.reduce((s, c) => s + c.attendancePercentage, 0) / total : 0;
  const risk = data.courses.filter(c => c.status === 'Risk' || c.status === 'Devamsız').length;

  const cardsY = addPremiumCards(doc, startY + 2, [
    { label: 'Toplam Ders', value: total, accent: MTU.navy },
    { label: 'Ort. Katılım', value: `%${avg.toFixed(1)}`, accent: attendanceColor(avg) },
    { label: 'Riskli Ders', value: risk, accent: risk > 0 ? MTU.error : MTU.success },
  ]);

  const tableData = data.courses.map((c, i) => [
    (i + 1).toString(),
    c.courseCode,
    c.courseName,
    `${c.attendedSessions}/${c.totalSessions}`,
    `%${safeRate(c.attendancePercentage)}`,
    c.status,
  ]);

  autoTable(doc, {
    startY: cardsY + 2,
    head: [['#', 'Ders Kodu', 'Ders Adı', 'Oturum', 'Katılım', 'Durum']],
    body: tableData,
    ...premiumTableDefaults(),
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 25 },
      2: { cellWidth: 'auto' },
      3: { cellWidth: 25, halign: 'center' },
      4: { cellWidth: 25, halign: 'center' },
      5: { cellWidth: 25, halign: 'center' },
    },
    didDrawCell: (cellData: any) => {
      if (cellData.column.index === 4 && cellData.section === 'body') {
        const raw = String(cellData.cell.raw);
        const num = parseFloat(raw.replace('%', ''));
        if (!isNaN(num)) {
          cellData.cell.styles.textColor = attendanceColor(num);
          cellData.cell.styles.fontStyle = 'bold';
        }
      }
      if (cellData.column.index === 5 && cellData.section === 'body') {
        const status = cellData.cell.raw;
        if (status === 'Başarılı') {
          cellData.cell.styles.textColor = MTU.success;
          cellData.cell.styles.fontStyle = 'bold';
        } else if (status === 'Risk') {
          cellData.cell.styles.textColor = MTU.warning;
          cellData.cell.styles.fontStyle = 'bold';
        } else if (status === 'Devamsız') {
          cellData.cell.styles.textColor = MTU.error;
          cellData.cell.styles.fontStyle = 'bold';
        }
      }
    },
  });

  addPremiumFooter(doc);
  doc.save(`Ogrenci_Raporu_${data.studentNumber}_${new Date().toISOString().split('T')[0]}.pdf`);
}

// ═══════════════════════════════════════════════════════════════
// COURSE REPORT EXPORT (Ders Raporu)
// ═══════════════════════════════════════════════════════════════

export interface CourseAttendanceReportDto {
  courseId: number;
  courseName: string;
  courseCode: string;
  teacherName: string;
  totalSessions: number;
  totalStudents: number;
  averageAttendanceRate: number;
  studentsAtRisk: number;
  students: Array<{
    studentId: number;
    studentName: string;
    studentNumber: string;
    attendedSessions: number;
    attendancePercentage: number;
    status: 'Başarılı' | 'Devamsız' | 'Risk';
  }>;
}

export async function exportCourseReportPDF(data: CourseAttendanceReportDto): Promise<void> {
  const doc = new jsPDF('l', 'mm', 'a4');
  registerFont(doc);
  const logo = await loadLogo();

  const startY = addPremiumHeader(doc, {
    title: 'Ders Yoklama Raporu',
    subtitle: `${data.courseName} (${data.courseCode})`,
    generatedBy: data.teacherName,
    logo,
  });

  const cardsY = addPremiumCards(doc, startY + 2, [
    { label: 'Toplam Öğrenci', value: data.totalStudents, accent: MTU.navy },
    { label: 'Toplam Oturum', value: data.totalSessions, accent: MTU.turquoise },
    { label: 'Ort. Katılım', value: `%${safeRate(data.averageAttendanceRate)}`, accent: attendanceColor(data.averageAttendanceRate ?? 0) },
    { label: 'Riskli Öğrenci', value: data.studentsAtRisk, accent: data.studentsAtRisk > 0 ? MTU.error : MTU.success },
  ]);

  const tableData = data.students.map((s, i) => [
    (i + 1).toString(),
    s.studentNumber,
    s.studentName,
    `${s.attendedSessions}/${data.totalSessions}`,
    `%${safeRate(s.attendancePercentage)}`,
    s.status,
  ]);

  autoTable(doc, {
    startY: cardsY + 2,
    head: [['#', 'Öğrenci No', 'Ad Soyad', 'Oturum', 'Katılım', 'Durum']],
    body: tableData,
    ...premiumTableDefaults(),
    columnStyles: {
      0: { cellWidth: 12, halign: 'center' },
      1: { cellWidth: 30 },
      2: { cellWidth: 'auto' },
      3: { cellWidth: 25, halign: 'center' },
      4: { cellWidth: 25, halign: 'center' },
      5: { cellWidth: 25, halign: 'center' },
    },
    didDrawCell: (cellData: any) => {
      if (cellData.column.index === 4 && cellData.section === 'body') {
        const raw = String(cellData.cell.raw);
        const num = parseFloat(raw.replace('%', ''));
        if (!isNaN(num)) {
          cellData.cell.styles.textColor = attendanceColor(num);
          cellData.cell.styles.fontStyle = 'bold';
        }
      }
      if (cellData.column.index === 5 && cellData.section === 'body') {
        const status = cellData.cell.raw;
        if (status === 'Başarılı') {
          cellData.cell.styles.textColor = MTU.success;
          cellData.cell.styles.fontStyle = 'bold';
        } else if (status === 'Risk') {
          cellData.cell.styles.textColor = MTU.warning;
          cellData.cell.styles.fontStyle = 'bold';
        } else if (status === 'Devamsız') {
          cellData.cell.styles.textColor = MTU.error;
          cellData.cell.styles.fontStyle = 'bold';
        }
      }
    },
  });

  addPremiumFooter(doc);
  doc.save(`Ders_Raporu_${data.courseCode}_${new Date().toISOString().split('T')[0]}.pdf`);
}

// ═══════════════════════════════════════════════════════════════
// DASHBOARD SUMMARY EXPORT (Genel Özet)
// ═══════════════════════════════════════════════════════════════

export interface DashboardSummaryDto {
  title: string;
  subtitle?: string;
  generatedBy: string;
  stats: Array<{ label: string; value: string | number }>;
  courses?: Array<{
    courseName: string;
    courseCode: string;
    attendanceRate: number;
    totalStudents: number;
  }>;
}

export async function exportDashboardSummaryPDF(data: DashboardSummaryDto): Promise<void> {
  const doc = new jsPDF('p', 'mm', 'a4');
  registerFont(doc);
  const logo = await loadLogo();

  const startY = addPremiumHeader(doc, {
    title: data.title,
    subtitle: data.subtitle,
    generatedBy: data.generatedBy,
    logo,
  });

  const cards = data.stats.map((s) => ({ label: s.label, value: s.value }));
  const cardsY = addPremiumCards(doc, startY + 2, cards);

  if (data.courses && data.courses.length > 0) {
    const sectionY = addSectionDivider(doc, 'Ders Bazında Katılım', cardsY + 4);

    const tableData = data.courses.map((c, i) => [
      (i + 1).toString(),
      c.courseCode || '',
      c.courseName || '',
      (c.totalStudents ?? 0).toString(),
      `%${(c.attendanceRate ?? 0).toFixed(1)}`,
    ]);

    autoTable(doc, {
      startY: sectionY,
      head: [['#', 'Kod', 'Ders Adı', 'Öğrenci', 'Katılım']],
      body: tableData,
      ...premiumTableDefaults(),
      columnStyles: {
        0: { cellWidth: 10, halign: 'center' },
        1: { cellWidth: 25 },
        2: { cellWidth: 'auto' },
        3: { cellWidth: 25, halign: 'center' },
        4: { cellWidth: 25, halign: 'center' },
      },
      didDrawCell: attendanceCellHook(4),
    });
  }

  addPremiumFooter(doc);
  doc.save(`Ozet_Rapor_${new Date().toISOString().split('T')[0]}.pdf`);
}
