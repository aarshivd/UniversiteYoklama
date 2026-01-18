// ═══════════════════════════════════════════════════════════════
// PDF EXPORT UTILITIES
// MTÜ Yoklama Sistemi - PDF Dışa Aktarma Fonksiyonları
// ═══════════════════════════════════════════════════════════════

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

// ═══════════════════════════════════════════════════════════════
// MTÜ KURUMSAL RENKLER (PDF için)
// ═══════════════════════════════════════════════════════════════

const MTU_COLORS = {
  navy: [38, 47, 89] as [number, number, number],
  turquoise: [18, 167, 205] as [number, number, number],
  gold: [185, 156, 113] as [number, number, number],
  success: [16, 185, 129] as [number, number, number],
  warning: [239, 127, 26] as [number, number, number],
  error: [244, 63, 94] as [number, number, number],
  gray: [114, 114, 113] as [number, number, number],
  lightGray: [245, 245, 245] as [number, number, number],
};

// ═══════════════════════════════════════════════════════════════
// HELPER FUNCTIONS
// ═══════════════════════════════════════════════════════════════

/**
 * PDF'e MTÜ kurumsal header ekler
 */
function addMTUHeader(doc: jsPDF, title: string, subtitle?: string): number {
  const pageWidth = doc.internal.pageSize.width;

  // Üniversite adı
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...MTU_COLORS.navy);
  doc.text('MALATYA TURGUT ÖZAL ÜNİVERSİTESİ', pageWidth / 2, 15, { align: 'center' });

  // Alt başlık (fakülte/bölüm vs.)
  if (subtitle) {
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(subtitle, pageWidth / 2, 22, { align: 'center' });
  }

  // Rapor başlığı
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...MTU_COLORS.turquoise);
  doc.text(title, pageWidth / 2, subtitle ? 30 : 25, { align: 'center' });

  // Çizgi
  doc.setDrawColor(...MTU_COLORS.navy);
  doc.setLineWidth(0.5);
  const lineY = subtitle ? 35 : 30;
  doc.line(14, lineY, pageWidth - 14, lineY);

  return lineY + 5; // Return Y position for next content
}

/**
 * PDF'e footer ekler
 */
function addMTUFooter(doc: jsPDF): void {
  const pageCount = doc.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.width;
  const pageHeight = doc.internal.pageSize.height;

  doc.setFontSize(8);
  doc.setTextColor(...MTU_COLORS.gray);

  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);

    // Çizgi
    doc.setDrawColor(...MTU_COLORS.lightGray);
    doc.line(14, pageHeight - 15, pageWidth - 14, pageHeight - 15);

    // Sol: Oluşturulma tarihi
    doc.text(
      `Oluşturulma: ${new Date().toLocaleString('tr-TR')}`,
      14,
      pageHeight - 10
    );

    // Sağ: Sayfa numarası
    doc.text(
      `Sayfa ${i} / ${pageCount}`,
      pageWidth - 14,
      pageHeight - 10,
      { align: 'right' }
    );
  }
}

/**
 * Özet istatistik kartları ekler
 */
function addSummaryCards(
  doc: jsPDF,
  startY: number,
  cards: Array<{ label: string; value: string | number; color?: [number, number, number] }>
): number {
  const cardWidth = 45;
  const cardHeight = 20;
  const cardGap = 5;
  const cardsPerRow = 4;
  const startX = 14;

  cards.forEach((card, index) => {
    const row = Math.floor(index / cardsPerRow);
    const col = index % cardsPerRow;
    const x = startX + col * (cardWidth + cardGap);
    const y = startY + row * (cardHeight + cardGap);

    // Kart arka planı
    doc.setFillColor(...(card.color || MTU_COLORS.lightGray));
    doc.roundedRect(x, y, cardWidth, cardHeight, 2, 2, 'F');

    // Değer
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...MTU_COLORS.navy);
    doc.text(String(card.value), x + cardWidth / 2, y + 9, { align: 'center' });

    // Etiket
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...MTU_COLORS.gray);
    doc.text(card.label, x + cardWidth / 2, y + 16, { align: 'center' });
  });

  const totalRows = Math.ceil(cards.length / cardsPerRow);
  return startY + totalRows * (cardHeight + cardGap);
}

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

export const exportSessionAttendanceToPDF = (data: SessionAttendanceData) => {
  const doc = new jsPDF('l', 'mm', 'a4'); // Landscape, millimeters, A4

  // Başlık
  doc.setFontSize(16);
  doc.text('Oturum Yoklama Raporu', 14, 15);

  // Oturum bilgileri
  doc.setFontSize(10);
  const sessionDate = new Date(data.sessionDate).toLocaleDateString('tr-TR');
  
  const sessionInfo = [
    ['Ders:', `${data.courseName} (${data.courseCode})`],
    ['Öğretim Görevlisi:', data.teacherName],
    ['Oturum Tarihi:', sessionDate],
    ['Saat:', `${data.startTime} - ${data.endTime}`],
    ['Oturum Türü:', data.sessionType === 'Theoretical' ? 'Teorik' : 'Uygulamalı'],
    ['Sınıf:', `${data.classroomName} (${data.buildingName})`],
    ['Yoklama Süresi:', 
      data.attendanceStartTime && data.attendanceEndTime
        ? `${new Date(data.attendanceStartTime).toLocaleTimeString('tr-TR')} - ${new Date(data.attendanceEndTime).toLocaleTimeString('tr-TR')}`
        : 'Başlatılmadı'
    ],
    ['Kayıtlı Öğrenci:', data.enrolledStudentsCount.toString()],
    ['Katılan Öğrenci:', data.attendedStudentsCount.toString()],
    ['Katılım Oranı:', `%${data.attendanceRate.toFixed(2)}`]
  ];

  autoTable(doc, {
    startY: 20,
    head: [],
    body: sessionInfo,
    theme: 'plain',
    styles: { fontSize: 9, cellPadding: 1.5 },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 40 },
      1: { cellWidth: 'auto' }
    }
  });

  // ✅ YENİ: Mesafe istatistikleri ekle
  const studentsWithDistance = data.studentAttendances.filter(s => s.distanceFromClassroom !== null);
  const avgDistance = studentsWithDistance.length > 0
    ? studentsWithDistance.reduce((sum, s) => sum + (s.distanceFromClassroom || 0), 0) / studentsWithDistance.length
    : 0;
  const maxDistance = studentsWithDistance.length > 0
    ? Math.max(...studentsWithDistance.map(s => s.distanceFromClassroom || 0))
    : 0;
  const minDistance = studentsWithDistance.length > 0
    ? Math.min(...studentsWithDistance.map(s => s.distanceFromClassroom || 0))
    : 0;

  // Mesafe istatistikleri tablosu
  if (studentsWithDistance.length > 0) {
    const distanceStats = [
      ['Mesafe Bilgisi Olan:', `${studentsWithDistance.length} öğrenci`],
      ['Ortalama Mesafe:', `${avgDistance.toFixed(1)}m`],
      ['En Yakın:', `${minDistance.toFixed(0)}m`],
      ['En Uzak:', `${maxDistance.toFixed(0)}m`]
    ];

    autoTable(doc, {
      startY: (doc as any).lastAutoTable.finalY + 5,
      head: [['📍 Mesafe İstatistikleri', '']],
      body: distanceStats,
      theme: 'plain',
      styles: { fontSize: 9, cellPadding: 1.5 },
      headStyles: {
        fillColor: [79, 70, 229],
        textColor: 255,
        fontStyle: 'bold',
        fontSize: 10
      },
      columnStyles: {
        0: { fontStyle: 'bold', cellWidth: 40 },
        1: { cellWidth: 'auto' }
      }
    });
  }

  // Öğrenci listesi tablosu
  const tableData = data.studentAttendances.map((student, index) => [
    (index + 1).toString(),
    student.studentNumber,
    student.studentName,
    student.attendanceStatus,
    student.attendanceTime 
      ? new Date(student.attendanceTime).toLocaleTimeString('tr-TR')
      : '-',
    // ✅ YENİ: Mesafe bilgisi her zaman gösteriliyor
    student.distanceFromClassroom !== null 
      ? `${student.distanceFromClassroom.toFixed(0)}m${student.isLocationValid ? ' ✓' : ' ⚠'}`
      : '-',
    student.attemptCount.toString(),
    student.isExcused ? 'Evet' : 'Hayır',
    student.lastFailureReason || '-'
  ]);

  autoTable(doc, {
    startY: (doc as any).lastAutoTable.finalY + 10,
    head: [[
      '#',
      'Öğrenci No',
      'Ad Soyad',
      'Durum',
      'Katılım Saati',
      'Mesafe', // ✅ Başlık güncellendi
      'Deneme',
      'Mazeret',
      'Not'
    ]],
    body: tableData,
    theme: 'grid',
    styles: { 
      fontSize: 8,
      cellPadding: 2,
      overflow: 'linebreak'
    },
    headStyles: {
      fillColor: [41, 128, 185],
      textColor: 255,
      fontStyle: 'bold'
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 25 },
      2: { cellWidth: 45 },
      3: { cellWidth: 28, halign: 'center' },
      4: { cellWidth: 25, halign: 'center' },
      5: { cellWidth: 22, halign: 'center' }, // ✅ Mesafe sütunu
      6: { cellWidth: 18, halign: 'center' },
      7: { cellWidth: 20, halign: 'center' },
      8: { cellWidth: 'auto' }
    },
    alternateRowStyles: { fillColor: [245, 245, 245] },
    didDrawCell: (data: any) => {
      // Duruma göre renklendirme
      if (data.column.index === 3 && data.section === 'body') {
        const status = data.cell.raw;
        if (status === 'Katıldı') {
          data.cell.styles.textColor = [46, 125, 50]; // Yeşil
          data.cell.styles.fontStyle = 'bold';
        } else if (status === 'Sınıf Dışında') {
          data.cell.styles.textColor = [255, 152, 0]; // Turuncu
        } else if (status === 'Katılmadı') {
          data.cell.styles.textColor = [211, 47, 47]; // Kırmızı
        }
      }
      
      // ✅ YENİ: Mesafe sütununa göre renklendirme
      if (data.column.index === 5 && data.section === 'body') {
        const distanceText = data.cell.raw as string;
        if (distanceText !== '-') {
          const distance = parseInt(distanceText);
          if (distanceText.includes('✓')) {
            // Geçerli mesafe - yeşil tonları
            data.cell.styles.textColor = [46, 125, 50];
            data.cell.styles.fontStyle = 'bold';
            if (distance <= 25) {
              data.cell.styles.fillColor = [200, 230, 201]; // Açık yeşil
            }
          } else if (distanceText.includes('⚠')) {
            // Geçersiz mesafe - turuncu/kırmızı tonları
            if (distance > 100) {
              data.cell.styles.textColor = [211, 47, 47]; // Kırmızı
              data.cell.styles.fillColor = [255, 205, 210]; // Açık kırmızı
            } else {
              data.cell.styles.textColor = [255, 152, 0]; // Turuncu
              data.cell.styles.fillColor = [255, 224, 178]; // Açık turuncu
            }
            data.cell.styles.fontStyle = 'bold';
          }
        }
      }
    }
  });

  // Alt bilgi
  const pageCount = (doc as any).internal.getNumberOfPages();
  doc.setFontSize(8);
  doc.setTextColor(128);
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.text(
      `Sayfa ${i} / ${pageCount} - Oluşturulma: ${new Date().toLocaleString('tr-TR')}`,
      14,
      doc.internal.pageSize.height - 10
    );
  }

  // PDF'i indir
  const fileName = `Yoklama_${data.courseCode}_${sessionDate.replace(/\./g, '-')}.pdf`;
  doc.save(fileName);
};

// ═══════════════════════════════════════════════════════════════
// YENİ EXPORT FONKSİYONLARI
// ═══════════════════════════════════════════════════════════════

/**
 * Öğrenci yoklama raporu DTO
 */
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

/**
 * Öğrenci yoklama raporunu PDF olarak dışa aktarır
 */
export function exportStudentReportPDF(data: StudentAttendanceReportDto): void {
  const doc = new jsPDF('p', 'mm', 'a4');

  // Header
  const startY = addMTUHeader(doc, 'Öğrenci Yoklama Raporu');

  // Öğrenci bilgileri
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...MTU_COLORS.navy);
  doc.text(`${data.studentName}`, 14, startY + 5);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...MTU_COLORS.gray);
  doc.text(`Öğrenci No: ${data.studentNumber}`, 14, startY + 11);

  // Özet kartlar
  const totalCourses = data.courses.length;
  const avgAttendance = totalCourses > 0
    ? data.courses.reduce((sum, c) => sum + c.attendancePercentage, 0) / totalCourses
    : 0;
  const riskCourses = data.courses.filter(c => c.status === 'Risk' || c.status === 'Devamsız').length;

  const cardsY = addSummaryCards(doc, startY + 18, [
    { label: 'Toplam Ders', value: totalCourses },
    { label: 'Ort. Katılım', value: `%${avgAttendance.toFixed(1)}` },
    { label: 'Riskli Ders', value: riskCourses, color: riskCourses > 0 ? MTU_COLORS.warning : MTU_COLORS.lightGray },
    { label: 'Başarılı', value: totalCourses - riskCourses, color: MTU_COLORS.success },
  ]);

  // Ders tablosu
  const tableData = data.courses.map((course, index) => [
    (index + 1).toString(),
    course.courseCode,
    course.courseName,
    `${course.attendedSessions}/${course.totalSessions}`,
    `%${course.attendancePercentage.toFixed(1)}`,
    course.status,
  ]);

  autoTable(doc, {
    startY: cardsY + 5,
    head: [['#', 'Ders Kodu', 'Ders Adı', 'Oturum', 'Katılım', 'Durum']],
    body: tableData,
    theme: 'grid',
    styles: { fontSize: 9, cellPadding: 3 },
    headStyles: {
      fillColor: MTU_COLORS.navy,
      textColor: 255,
      fontStyle: 'bold',
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 25 },
      2: { cellWidth: 'auto' },
      3: { cellWidth: 25, halign: 'center' },
      4: { cellWidth: 25, halign: 'center' },
      5: { cellWidth: 25, halign: 'center' },
    },
    alternateRowStyles: { fillColor: MTU_COLORS.lightGray },
    didDrawCell: (cellData: any) => {
      if (cellData.column.index === 5 && cellData.section === 'body') {
        const status = cellData.cell.raw;
        if (status === 'Başarılı') {
          cellData.cell.styles.textColor = MTU_COLORS.success;
          cellData.cell.styles.fontStyle = 'bold';
        } else if (status === 'Risk') {
          cellData.cell.styles.textColor = MTU_COLORS.warning;
          cellData.cell.styles.fontStyle = 'bold';
        } else if (status === 'Devamsız') {
          cellData.cell.styles.textColor = MTU_COLORS.error;
          cellData.cell.styles.fontStyle = 'bold';
        }
      }
    },
  });

  // Footer
  addMTUFooter(doc);

  // İndir
  const fileName = `Ogrenci_Raporu_${data.studentNumber}_${new Date().toISOString().split('T')[0]}.pdf`;
  doc.save(fileName);
}

/**
 * Ders yoklama raporu DTO
 */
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

/**
 * Ders yoklama raporunu PDF olarak dışa aktarır
 */
export function exportCourseReportPDF(data: CourseAttendanceReportDto): void {
  const doc = new jsPDF('l', 'mm', 'a4'); // Landscape

  // Header
  const startY = addMTUHeader(doc, 'Ders Yoklama Raporu', `${data.courseName} (${data.courseCode})`);

  // Ders bilgileri
  const infoY = startY + 5;
  doc.setFontSize(9);
  doc.setTextColor(...MTU_COLORS.gray);
  doc.text(`Öğretim Görevlisi: ${data.teacherName}`, 14, infoY);

  // Özet kartlar
  const cardsY = addSummaryCards(doc, infoY + 8, [
    { label: 'Toplam Öğrenci', value: data.totalStudents },
    { label: 'Toplam Oturum', value: data.totalSessions },
    { label: 'Ort. Katılım', value: `%${data.averageAttendanceRate.toFixed(1)}` },
    { label: 'Riskli Öğrenci', value: data.studentsAtRisk, color: data.studentsAtRisk > 0 ? MTU_COLORS.warning : MTU_COLORS.lightGray },
  ]);

  // Öğrenci tablosu
  const tableData = data.students.map((student, index) => [
    (index + 1).toString(),
    student.studentNumber,
    student.studentName,
    `${student.attendedSessions}/${data.totalSessions}`,
    `%${student.attendancePercentage.toFixed(1)}`,
    student.status,
  ]);

  autoTable(doc, {
    startY: cardsY + 5,
    head: [['#', 'Öğrenci No', 'Ad Soyad', 'Oturum', 'Katılım', 'Durum']],
    body: tableData,
    theme: 'grid',
    styles: { fontSize: 9, cellPadding: 3 },
    headStyles: {
      fillColor: MTU_COLORS.navy,
      textColor: 255,
      fontStyle: 'bold',
    },
    columnStyles: {
      0: { cellWidth: 12, halign: 'center' },
      1: { cellWidth: 30 },
      2: { cellWidth: 'auto' },
      3: { cellWidth: 25, halign: 'center' },
      4: { cellWidth: 25, halign: 'center' },
      5: { cellWidth: 25, halign: 'center' },
    },
    alternateRowStyles: { fillColor: MTU_COLORS.lightGray },
    didDrawCell: (cellData: any) => {
      if (cellData.column.index === 5 && cellData.section === 'body') {
        const status = cellData.cell.raw;
        if (status === 'Başarılı') {
          cellData.cell.styles.textColor = MTU_COLORS.success;
          cellData.cell.styles.fontStyle = 'bold';
        } else if (status === 'Risk') {
          cellData.cell.styles.textColor = MTU_COLORS.warning;
          cellData.cell.styles.fontStyle = 'bold';
        } else if (status === 'Devamsız') {
          cellData.cell.styles.textColor = MTU_COLORS.error;
          cellData.cell.styles.fontStyle = 'bold';
        }
      }
    },
  });

  // Footer
  addMTUFooter(doc);

  // İndir
  const fileName = `Ders_Raporu_${data.courseCode}_${new Date().toISOString().split('T')[0]}.pdf`;
  doc.save(fileName);
}

/**
 * Dashboard özet raporu DTO
 */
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

/**
 * Dashboard özet raporunu PDF olarak dışa aktarır
 */
export function exportDashboardSummaryPDF(data: DashboardSummaryDto): void {
  const doc = new jsPDF('p', 'mm', 'a4');

  // Header
  const startY = addMTUHeader(doc, data.title, data.subtitle);

  // Oluşturan bilgisi
  doc.setFontSize(9);
  doc.setTextColor(...MTU_COLORS.gray);
  doc.text(`Oluşturan: ${data.generatedBy}`, 14, startY + 5);

  // Özet kartlar
  const cards = data.stats.map((stat) => ({
    label: stat.label,
    value: stat.value,
  }));

  const cardsY = addSummaryCards(doc, startY + 12, cards);

  // Ders listesi (varsa)
  if (data.courses && data.courses.length > 0) {
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...MTU_COLORS.navy);
    doc.text('Ders Bazında Katılım', 14, cardsY + 10);

    const tableData = data.courses.map((course, index) => [
      (index + 1).toString(),
      course.courseCode,
      course.courseName,
      course.totalStudents.toString(),
      `%${course.attendanceRate.toFixed(1)}`,
    ]);

    autoTable(doc, {
      startY: cardsY + 15,
      head: [['#', 'Kod', 'Ders Adı', 'Öğrenci', 'Katılım']],
      body: tableData,
      theme: 'grid',
      styles: { fontSize: 9, cellPadding: 3 },
      headStyles: {
        fillColor: MTU_COLORS.turquoise,
        textColor: 255,
        fontStyle: 'bold',
      },
      columnStyles: {
        0: { cellWidth: 10, halign: 'center' },
        1: { cellWidth: 25 },
        2: { cellWidth: 'auto' },
        3: { cellWidth: 25, halign: 'center' },
        4: { cellWidth: 25, halign: 'center' },
      },
      alternateRowStyles: { fillColor: MTU_COLORS.lightGray },
    });
  }

  // Footer
  addMTUFooter(doc);

  // İndir
  const fileName = `Ozet_Rapor_${new Date().toISOString().split('T')[0]}.pdf`;
  doc.save(fileName);
}