// ═══════════════════════════════════════════════════════════════
// PDF EXPORT UTILITIES — Premium Kurumsal Tasarım
// MTÜ Yoklama Sistemi - Şık, Modern PDF Dışa Aktarma
// Roboto font ile tam Türkçe karakter desteği (İ,ı,ğ,Ğ,ş,Ş,ç,Ç,ö,Ö,ü,Ü)
// ═══════════════════════════════════════════════════════════════

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { ROBOTO_REGULAR_BASE64 } from './turkishFont';

// ═══════════════════════════════════════════════════════════════
// MTÜ KURUMSAL RENKLER
// ═══════════════════════════════════════════════════════════════

const MTU = {
  navy:       [38, 47, 89]    as [number, number, number],
  navyDark:   [14, 17, 35]    as [number, number, number],
  turquoise:  [18, 167, 205]  as [number, number, number],
  turqLight:  [232, 247, 251] as [number, number, number],  // #e8f7fb
  gold:       [185, 156, 113] as [number, number, number],
  goldLight:  [249, 246, 241] as [number, number, number],
  orange:     [239, 127, 26]  as [number, number, number],
  success:    [16, 185, 129]  as [number, number, number],
  warning:    [245, 158, 11]  as [number, number, number],
  error:      [239, 68, 68]   as [number, number, number],
  gray:       [114, 114, 113] as [number, number, number],
  grayLight:  [247, 247, 247] as [number, number, number],
  grayMed:    [200, 200, 200] as [number, number, number],
  white:      [255, 255, 255] as [number, number, number],
};

// Katılım oranına göre renk
function attendanceColor(rate: number): [number, number, number] {
  if (rate >= 80) return MTU.success;
  if (rate >= 60) return MTU.turquoise;
  if (rate >= 40) return MTU.warning;
  return MTU.error;
}

// Kart accent renkleri (index bazlı döngü)
const CARD_ACCENTS: [number, number, number][] = [
  MTU.turquoise, MTU.navy, MTU.success, MTU.gold, MTU.orange, MTU.error,
];

// ═══════════════════════════════════════════════════════════════
// FONT REGISTRATION
// ═══════════════════════════════════════════════════════════════

function registerFont(doc: jsPDF): void {
  doc.addFileToVFS('Roboto-Regular.ttf', ROBOTO_REGULAR_BASE64);
  doc.addFont('Roboto-Regular.ttf', 'Roboto', 'normal');
  doc.setFont('Roboto', 'normal');
}

// ═══════════════════════════════════════════════════════════════
// LOGO LOADING (async, cached)
// ═══════════════════════════════════════════════════════════════

let _logoCache: string | null = null;

async function loadLogo(): Promise<string | null> {
  if (_logoCache) return _logoCache;
  try {
    const resp = await fetch('/mtu-logo.png');
    const blob = await resp.blob();
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        _logoCache = reader.result as string;
        resolve(_logoCache);
      };
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

// ═══════════════════════════════════════════════════════════════
// PREMIUM HEADER
// ═══════════════════════════════════════════════════════════════

interface HeaderOpts {
  title: string;
  subtitle?: string;
  generatedBy?: string;
  logo?: string | null;
}

function addPremiumHeader(doc: jsPDF, opts: HeaderOpts): number {
  const pw = doc.internal.pageSize.width;
  const logo = opts.logo;

  // ── Logo + Üniversite Adı ─────────────────────────────────
  const logoX = 14;
  const logoY = 8;
  const logoSize = 18;
  const textX = logo ? logoX + logoSize + 4 : 14;

  if (logo) {
    try {
      doc.addImage(logo, 'PNG', logoX, logoY, logoSize, logoSize);
    } catch { /* logo yüklenemezse devam et */ }
  }

  // Üniversite adı
  doc.setFontSize(14);
  doc.setFont('Roboto', 'normal');
  doc.setTextColor(...MTU.navy);
  doc.text('MALATYA TURGUT ÖZAL ÜNİVERSİTESİ', textX, 15);

  // Alt metin
  doc.setFontSize(9);
  doc.setTextColor(...MTU.turquoise);
  doc.text('Yoklama Yönetim Sistemi', textX, 21);

  // ── Navy Bar ──────────────────────────────────────────────
  const barY = 28;
  const barH = 8;
  doc.setFillColor(...MTU.navy);
  doc.rect(0, barY, pw, barH, 'F');

  // ── Gold Accent Line ──────────────────────────────────────
  doc.setDrawColor(...MTU.gold);
  doc.setLineWidth(0.8);
  doc.line(0, barY + barH, pw, barY + barH);

  // ── Rapor Başlığı ─────────────────────────────────────────
  let y = barY + barH + 7;

  doc.setFontSize(13);
  doc.setFont('Roboto', 'normal');
  doc.setTextColor(...MTU.navy);
  doc.text(opts.title, 14, y);

  // Sağ: Tarih
  doc.setFontSize(8);
  doc.setTextColor(...MTU.gray);
  const dateStr = new Date().toLocaleDateString('tr-TR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
  doc.text(dateStr, pw - 14, y, { align: 'right' });

  y += 5;

  if (opts.subtitle) {
    doc.setFontSize(9);
    doc.setTextColor(...MTU.gray);
    doc.text(opts.subtitle, 14, y);
    y += 4;
  }

  if (opts.generatedBy) {
    doc.setFontSize(8);
    doc.setTextColor(...MTU.gray);
    doc.text(`Oluşturan: ${opts.generatedBy}`, pw - 14, y, { align: 'right' });
    y += 4;
  }

  // ── Turquoise ince ayraç ──────────────────────────────────
  doc.setDrawColor(...MTU.turquoise);
  doc.setLineWidth(0.3);
  doc.line(14, y, pw - 14, y);

  return y + 4;
}

// ═══════════════════════════════════════════════════════════════
// SECTION DIVIDER (Tam rapor bölüm geçişleri)
// ═══════════════════════════════════════════════════════════════

function addSectionDivider(doc: jsPDF, title: string, startY: number): number {
  const pw = doc.internal.pageSize.width;

  // Navy bar
  doc.setFillColor(...MTU.navy);
  doc.rect(14, startY, pw - 28, 9, 'F');

  // Başlık (beyaz)
  doc.setFontSize(11);
  doc.setFont('Roboto', 'normal');
  doc.setTextColor(...MTU.white);
  doc.text(title, 20, startY + 6.5);

  // Gold accent
  doc.setDrawColor(...MTU.gold);
  doc.setLineWidth(0.6);
  doc.line(14, startY + 9, pw - 14, startY + 9);

  return startY + 14;
}

// ═══════════════════════════════════════════════════════════════
// PREMIUM SUMMARY CARDS
// ═══════════════════════════════════════════════════════════════

function addPremiumCards(
  doc: jsPDF,
  startY: number,
  cards: Array<{ label: string; value: string | number; accent?: [number, number, number] }>,
): number {
  const pw = doc.internal.pageSize.width;
  const margin = 14;
  const gap = 4;
  const perRow = 3;
  const cardW = (pw - margin * 2 - gap * (perRow - 1)) / perRow;
  const cardH = 22;
  const accentW = 2.5;

  cards.forEach((card, i) => {
    const row = Math.floor(i / perRow);
    const col = i % perRow;
    const x = margin + col * (cardW + gap);
    const y = startY + row * (cardH + gap);
    const accent = card.accent || CARD_ACCENTS[i % CARD_ACCENTS.length];

    // Kart arka planı
    doc.setFillColor(...MTU.grayLight);
    doc.roundedRect(x, y, cardW, cardH, 2, 2, 'F');

    // Sol accent bar
    doc.setFillColor(...accent);
    doc.roundedRect(x, y, accentW, cardH, 2, 0, 'F');
    // Üstü kapatmak için küçük dikdörtgen
    doc.rect(x + 1.5, y, 1, cardH, 'F');

    // Değer
    doc.setFontSize(15);
    doc.setFont('Roboto', 'normal');
    doc.setTextColor(...MTU.navy);
    doc.text(String(card.value), x + accentW + 5, y + 10);

    // Etiket
    doc.setFontSize(7.5);
    doc.setTextColor(...MTU.gray);
    doc.text(card.label, x + accentW + 5, y + 17);

    // Alt çizgi (accent rengi)
    doc.setDrawColor(...accent);
    doc.setLineWidth(0.4);
    doc.line(x + accentW + 4, y + cardH - 2, x + cardW - 4, y + cardH - 2);
  });

  const rows = Math.ceil(cards.length / perRow);
  return startY + rows * (cardH + gap) + 2;
}

// ═══════════════════════════════════════════════════════════════
// PREMIUM FOOTER
// ═══════════════════════════════════════════════════════════════

function addPremiumFooter(doc: jsPDF): void {
  const count = doc.getNumberOfPages();
  const pw = doc.internal.pageSize.width;
  const ph = doc.internal.pageSize.height;

  const dateStr = new Date().toLocaleDateString('tr-TR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });

  for (let i = 1; i <= count; i++) {
    doc.setPage(i);

    // Gold çizgi
    doc.setDrawColor(...MTU.gold);
    doc.setLineWidth(0.3);
    doc.line(14, ph - 14, pw - 14, ph - 14);

    doc.setFontSize(7);
    doc.setFont('Roboto', 'normal');

    // Sol: Sistem adı
    doc.setTextColor(...MTU.turquoise);
    doc.text('MTÜ Yoklama Sistemi', 14, ph - 9);

    // Orta: Tarih
    doc.setTextColor(...MTU.gray);
    doc.text(dateStr, pw / 2, ph - 9, { align: 'center' });

    // Sağ: Sayfa
    doc.setTextColor(...MTU.gray);
    doc.text(`Sayfa ${i} / ${count}`, pw - 14, ph - 9, { align: 'right' });
  }
}

// ═══════════════════════════════════════════════════════════════
// PREMIUM TABLE DEFAULTS
// ═══════════════════════════════════════════════════════════════

function premiumTableDefaults() {
  return {
    theme: 'grid' as const,
    styles: {
      font: 'Roboto',
      fontSize: 8.5,
      cellPadding: 3,
      lineColor: MTU.grayMed,
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: MTU.navy,
      textColor: 255 as const,
      fontStyle: 'bold' as const,
      fontSize: 9,
    },
    alternateRowStyles: {
      fillColor: MTU.turqLight,
    },
  };
}

// Katılım sütunu renklendirme hook'u
function attendanceCellHook(colIndex: number) {
  return (data: any) => {
    if (data.column.index === colIndex && data.section === 'body') {
      const raw = String(data.cell.raw);
      const num = parseFloat(raw.replace('%', '').replace(',', '.'));
      if (!isNaN(num)) {
        data.cell.styles.textColor = attendanceColor(num);
        data.cell.styles.fontStyle = 'bold';
      }
    }
  };
}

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

  // Header
  const startY = addPremiumHeader(doc, {
    title: 'Oturum Yoklama Raporu',
    subtitle: `${data.courseName} (${data.courseCode})`,
    generatedBy: data.teacherName,
    logo,
  });

  // Oturum bilgileri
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

  // KPI kartlar
  const cardsY = addPremiumCards(doc, (doc as any).lastAutoTable.finalY + 4, [
    { label: 'Kayıtlı Öğrenci', value: data.enrolledStudentsCount, accent: MTU.navy },
    { label: 'Katılan Öğrenci', value: data.attendedStudentsCount, accent: MTU.success },
    { label: 'Katılım Oranı', value: `%${data.attendanceRate.toFixed(1)}`, accent: attendanceColor(data.attendanceRate) },
  ]);

  // Mesafe istatistikleri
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

  // Öğrenci listesi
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

  // Özet kartlar
  const total = data.courses.length;
  const avg = total > 0 ? data.courses.reduce((s, c) => s + c.attendancePercentage, 0) / total : 0;
  const risk = data.courses.filter(c => c.status === 'Risk' || c.status === 'Devamsız').length;

  const cardsY = addPremiumCards(doc, startY + 2, [
    { label: 'Toplam Ders', value: total, accent: MTU.navy },
    { label: 'Ort. Katılım', value: `%${avg.toFixed(1)}`, accent: attendanceColor(avg) },
    { label: 'Riskli Ders', value: risk, accent: risk > 0 ? MTU.error : MTU.success },
  ]);

  // Ders tablosu
  const tableData = data.courses.map((c, i) => [
    (i + 1).toString(),
    c.courseCode,
    c.courseName,
    `${c.attendedSessions}/${c.totalSessions}`,
    `%${c.attendancePercentage.toFixed(1)}`,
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
    { label: 'Ort. Katılım', value: `%${data.averageAttendanceRate.toFixed(1)}`, accent: attendanceColor(data.averageAttendanceRate) },
    { label: 'Riskli Öğrenci', value: data.studentsAtRisk, accent: data.studentsAtRisk > 0 ? MTU.error : MTU.success },
  ]);

  const tableData = data.students.map((s, i) => [
    (i + 1).toString(),
    s.studentNumber,
    s.studentName,
    `${s.attendedSessions}/${data.totalSessions}`,
    `%${s.attendancePercentage.toFixed(1)}`,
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

  // Özet kartlar
  const cards = data.stats.map((s) => ({ label: s.label, value: s.value }));
  const cardsY = addPremiumCards(doc, startY + 2, cards);

  // Ders listesi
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

// ═══════════════════════════════════════════════════════════════
// GLOBAL COMPLETE REPORT (Tam Rapor — Tüm bölümler tek PDF)
// ═══════════════════════════════════════════════════════════════

import type { FacultyAttendanceSummary, FacultyCourseAttendance } from '@/types/admin.types';
import type { StudentAtRiskDetail } from '@/types/report.types';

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
  const { summaryStats, faculties, coursesReport } = data;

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
    { label: 'Katılım Oranı', value: `%${summaryStats.overallAttendanceRate.toFixed(1)}`, accent: attendanceColor(summaryStats.overallAttendanceRate) },
    { label: 'Riskli Öğrenci', value: summaryStats.totalStudentsAtRisk, accent: summaryStats.totalStudentsAtRisk > 0 ? MTU.error : MTU.success },
    { label: 'Aktif Ders', value: summaryStats.totalCourses, accent: MTU.gold },
    { label: 'Fakülte Sayısı', value: summaryStats.totalFaculties, accent: MTU.orange },
  ]);

  // Fakülte özet tablosu (kısa — ilk sayfada)
  if (faculties.length > 0) {
    y = addSectionDivider(doc, 'Fakülte Özeti', y + 4);

    autoTable(doc, {
      startY: y,
      head: [['Fakülte', 'Bölüm', 'Ders', 'Oturum', 'Öğrenci', 'Katılım', 'Riskli']],
      body: faculties.map(f => [
        f.facultyName,
        f.departmentCount,
        f.courseCount,
        f.totalSessions,
        f.studentCount,
        `%${f.attendanceRate.toFixed(1)}`,
        f.studentsAtRisk,
      ]),
      ...premiumTableDefaults(),
      columnStyles: {
        0: { cellWidth: 'auto' },
        1: { cellWidth: 18, halign: 'center' },
        2: { cellWidth: 18, halign: 'center' },
        3: { cellWidth: 20, halign: 'center' },
        4: { cellWidth: 20, halign: 'center' },
        5: { cellWidth: 22, halign: 'center' },
        6: { cellWidth: 18, halign: 'center' },
      },
      didDrawCell: (cellData: any) => {
        // Katılım oranı renklendirme
        if (cellData.column.index === 5 && cellData.section === 'body') {
          const raw = String(cellData.cell.raw);
          const num = parseFloat(raw.replace('%', ''));
          if (!isNaN(num)) {
            cellData.cell.styles.textColor = attendanceColor(num);
            cellData.cell.styles.fontStyle = 'bold';
          }
        }
        // Riskli öğrenci vurgu
        if (cellData.column.index === 6 && cellData.section === 'body') {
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
  // BÖLÜM 2: DERS RAPORU (yeni sayfa)
  // ════════════════════════════════════════════════════════════

  if (coursesReport.length > 0) {
    doc.addPage();
    y = 14;
    y = addSectionDivider(doc, 'Ders Katılım Raporu', y);

    autoTable(doc, {
      startY: y,
      head: [['#', 'Ders Kodu', 'Ders Adı', 'Öğretmen', 'Bölüm', 'Oturum', 'Öğrenci', 'Katılım', 'Riskli']],
      body: coursesReport.map((c, i) => [
        (i + 1).toString(),
        c.courseCode,
        c.courseName,
        c.teacherName,
        c.departmentName,
        c.totalSessions,
        c.studentCount,
        `%${c.attendanceRate.toFixed(1)}`,
        c.studentsAtRisk,
      ]),
      ...premiumTableDefaults(),
      styles: { ...premiumTableDefaults().styles, fontSize: 7.5 },
      columnStyles: {
        0: { cellWidth: 8, halign: 'center' },
        1: { cellWidth: 20 },
        2: { cellWidth: 'auto' },
        3: { cellWidth: 30 },
        4: { cellWidth: 28 },
        5: { cellWidth: 16, halign: 'center' },
        6: { cellWidth: 16, halign: 'center' },
        7: { cellWidth: 18, halign: 'center' },
        8: { cellWidth: 14, halign: 'center' },
      },
      didDrawCell: (cellData: any) => {
        if (cellData.column.index === 7 && cellData.section === 'body') {
          const raw = String(cellData.cell.raw);
          const num = parseFloat(raw.replace('%', ''));
          if (!isNaN(num)) {
            cellData.cell.styles.textColor = attendanceColor(num);
            cellData.cell.styles.fontStyle = 'bold';
          }
        }
        if (cellData.column.index === 8 && cellData.section === 'body') {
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
  // BÖLÜM 3: RİSK ANALİZİ (yeni sayfa)
  // ════════════════════════════════════════════════════════════

  doc.addPage();
  y = 14;
  y = addSectionDivider(doc, 'Fakülte Bazlı Risk Analizi', y);

  // Fakülte risk tablosu
  const riskData = faculties.map(f => [
    f.facultyName,
    f.studentsAtRisk,
    f.studentCount,
    f.studentCount > 0 ? `%${((f.studentsAtRisk / f.studentCount) * 100).toFixed(1)}` : '%0',
  ]);

  autoTable(doc, {
    startY: y,
    head: [['Fakülte', 'Riskli Öğrenci', 'Toplam Öğrenci', 'Risk Oranı']],
    body: riskData,
    ...premiumTableDefaults(),
    columnStyles: {
      0: { cellWidth: 'auto' },
      1: { cellWidth: 30, halign: 'center' },
      2: { cellWidth: 30, halign: 'center' },
      3: { cellWidth: 30, halign: 'center' },
    },
    didDrawCell: (cellData: any) => {
      if (cellData.column.index === 1 && cellData.section === 'body') {
        const val = Number(cellData.cell.raw);
        if (val > 0) {
          cellData.cell.styles.textColor = MTU.error;
          cellData.cell.styles.fontStyle = 'bold';
        }
      }
      if (cellData.column.index === 3 && cellData.section === 'body') {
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

  // Footer
  addPremiumFooter(doc);

  const dateStr = new Date().toLocaleDateString('tr-TR').replace(/\./g, '-');
  doc.save(`MTU_Tam_Rapor_${dateStr}.pdf`);
}
