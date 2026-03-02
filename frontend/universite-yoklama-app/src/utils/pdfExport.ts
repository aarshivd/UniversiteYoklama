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
// FONT REGISTRATION & TEXT STYLE HELPER
// ═══════════════════════════════════════════════════════════════

function registerFont(doc: jsPDF): void {
  doc.addFileToVFS('Roboto-Regular.ttf', ROBOTO_REGULAR_BASE64);
  doc.addFont('Roboto-Regular.ttf', 'Roboto', 'normal');
  doc.addFont('Roboto-Regular.ttf', 'Roboto', 'bold');
  doc.setFont('Roboto', 'normal');
}

/** Font + size + color'ı tek çağrıda set eder. Türkçe karakter desteği için font her zaman Roboto olmalı. */
function setTextStyle(doc: jsPDF, size: number, color?: [number, number, number]): void {
  doc.setFontSize(size);
  doc.setFont('Roboto', 'normal');
  if (color) doc.setTextColor(...color);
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
  setTextStyle(doc, 14, MTU.navy);
  doc.text('MALATYA TURGUT ÖZAL ÜNİVERSİTESİ', textX, 15);

  // Alt metin
  setTextStyle(doc, 9, MTU.turquoise);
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

  setTextStyle(doc, 13, MTU.navy);
  doc.text(opts.title, 14, y);

  // Sağ: Tarih
  setTextStyle(doc, 8, MTU.gray);
  const dateStr = new Date().toLocaleDateString('tr-TR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
  doc.text(dateStr, pw - 14, y, { align: 'right' });

  y += 5;

  if (opts.subtitle) {
    setTextStyle(doc, 9, MTU.gray);
    doc.text(opts.subtitle, 14, y);
    y += 4;
  }

  if (opts.generatedBy) {
    setTextStyle(doc, 8, MTU.gray);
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
  setTextStyle(doc, 11, MTU.white);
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
    setTextStyle(doc, 15, MTU.navy);
    doc.text(String(card.value), x + accentW + 5, y + 10);

    // Etiket
    setTextStyle(doc, 7.5, MTU.gray);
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

    setTextStyle(doc, 7, MTU.turquoise);

    // Sol: Sistem adı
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
      font: 'Roboto',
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
    { label: 'Katılım Oranı', value: `%${summaryStats.overallAttendanceRate.toFixed(1)}`, accent: attendanceColor(summaryStats.overallAttendanceRate) },
    { label: 'Devamsız Öğrenci', value: summaryStats.totalStudentsAtRisk, accent: summaryStats.totalStudentsAtRisk > 0 ? MTU.error : MTU.success },
    { label: 'Aktif Ders', value: summaryStats.totalCourses, accent: MTU.gold },
    { label: 'Fakülte Sayısı', value: summaryStats.totalFaculties, accent: MTU.orange },
  ]);

  // Fakülte özet tablosu
  if (faculties.length > 0) {
    y = addSectionDivider(doc, 'Fakülte Özeti', y + 4);

    autoTable(doc, {
      startY: y,
      head: [['#', 'Fakülte', 'Kod', 'Dekan', 'Bölüm', 'Ders', 'Öğrt.', 'Öğrenci', 'Oturum', 'Katılım', 'Devamsız', 'Aşan', 'Devam']],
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
        `%${f.attendanceRate.toFixed(1)}`,
        f.studentsAtRisk,
        f.studentsExceeded,
        f.studentsContinuing,
      ]),
      ...premiumTableDefaults(),
      styles: { ...premiumTableDefaults().styles, fontSize: 7 },
      columnStyles: {
        0: { cellWidth: 7, halign: 'center' },
        1: { cellWidth: 'auto' },
        2: { cellWidth: 12 },
        3: { cellWidth: 24 },
        4: { cellWidth: 12, halign: 'center' },
        5: { cellWidth: 12, halign: 'center' },
        6: { cellWidth: 12, halign: 'center' },
        7: { cellWidth: 16, halign: 'center' },
        8: { cellWidth: 14, halign: 'center' },
        9: { cellWidth: 16, halign: 'center' },
        10: { cellWidth: 14, halign: 'center' },
        11: { cellWidth: 12, halign: 'center' },
        12: { cellWidth: 14, halign: 'center' },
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

  // Fakülte Katılım Grafiği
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
      head: [['#', 'Ders Kodu', 'Ders Adı', 'Tür', 'Öğretmen', 'Bölüm', 'Öğrenci', 'Oturum', 'Katılım', 'Devamsız', 'Son Oturum']],
      body: coursesReport.map((c, i) => [
        i + 1,
        c.courseCode,
        c.courseName,
        translateSessionType(c.courseType),
        c.teacherName,
        c.departmentName,
        c.studentCount,
        c.totalSessions,
        `%${c.attendanceRate.toFixed(1)}`,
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

    // En Yüksek Katılımlı Dersler
    const topCourses = [...activeCourses].sort((a, b) => b.attendanceRate - a.attendanceRate).slice(0, 10);
    y = drawHorizontalBarChart(doc, y, topCourses.map(c => ({
      label: `${c.courseCode} - ${c.courseName}`,
      value: c.attendanceRate,
      color: attendanceColor(c.attendanceRate),
    })), 'En Yüksek Katılımlı Dersler');

    // En Düşük Katılımlı Dersler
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
  y = addSectionDivider(doc, 'Fakülte Devamsızlık Durumu', y);

  // 3 KPI Kart
  const totalStudents = faculties.reduce((s, f) => s + f.studentCount, 0);
  const totalRisk = studentsAtRisk.length;
  const riskRate = totalStudents > 0 ? (totalRisk / totalStudents) * 100 : 0;
  const affectedFaculties = faculties.filter(f => f.studentsAtRisk > 0).length;

  y = addPremiumCards(doc, y + 2, [
    { label: 'Devamsız Öğrenci', value: totalRisk, accent: totalRisk > 0 ? MTU.error : MTU.success },
    { label: 'Devamsızlık Oranı', value: `%${riskRate.toFixed(1)}`, accent: attendanceColor(100 - riskRate) },
    { label: 'Etkilenen Fakülte', value: affectedFaculties, accent: MTU.orange },
  ]);

  // Fakülte devamsızlık tablosu
  autoTable(doc, {
    startY: y + 2,
    head: [['#', 'Fakülte', 'Dekan', 'Toplam Öğrenci', 'Devamsız', 'Aşan', 'Devam Eden', 'Devamsızlık (%)']],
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

  // Devamsızlık Oranı Grafiği
  const riskFaculties = faculties.filter(f => f.studentCount > 0);
  if (riskFaculties.length > 0) {
    const riskChartY = (doc as any).lastAutoTable?.finalY ?? y + 30;
    const chartStartY = checkPageBreak(doc, riskFaculties.length * 10 + 20, riskChartY + 6);
    y = drawHorizontalBarChart(doc, chartStartY, riskFaculties.map(f => ({
      label: safeFacultyName(f),
      value: f.studentCount > 0 ? (f.studentsAtRisk / f.studentCount) * 100 : 0,
      color: MTU.error,
    })), 'Fakülte Devamsızlık Oranları (%)');
  }

  // Devamsız Öğrenci Detay Tablosu
  if (studentsAtRisk.length > 0) {
    const detailY = (doc as any).lastAutoTable?.finalY ?? y + 30;
    const startY2 = checkPageBreak(doc, 30, detailY + 6);
    const sectionY = addSectionDivider(doc, 'Devamsız Öğrenci Detay Tablosu', startY2);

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
        `%${s.attendanceRate.toFixed(1)}`,
        translateRiskLevel(s.riskLevel),
      ]),
      ...premiumTableDefaults(),
      styles: { ...premiumTableDefaults().styles, fontSize: 7 },
      columnStyles: {
        0: { cellWidth: 7, halign: 'center' },
        1: { cellWidth: 18 },
        2: { cellWidth: 26 },
        3: { cellWidth: 24 },
        4: { cellWidth: 16 },
        5: { cellWidth: 'auto' },
        6: { cellWidth: 18 },
        7: { cellWidth: 14, halign: 'center' },
        8: { cellWidth: 16, halign: 'center' },
        9: { cellWidth: 12, halign: 'center' },
        10: { cellWidth: 16, halign: 'center' },
        11: { cellWidth: 16, halign: 'center' },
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

  // Footer
  addPremiumFooter(doc);

  const dateStr = new Date().toLocaleDateString('tr-TR').replace(/\./g, '-');
  doc.save(`MTU_Tam_Rapor_${dateStr}.pdf`);
}

// ═══════════════════════════════════════════════════════════════
// FACULTY COMPLETE REPORT (SuperAdmin - Fakülte Tam Kapsamlı)
// Hiyerarşi: Fakülte → Bölümler → Dersler → Oturumlar
// ═══════════════════════════════════════════════════════════════

import type { FacultyCompleteReport, DepartmentCompleteReport } from '@/types/report.types';
import type { StudentAtRiskDetail } from '@/types/report.types';

/**
 * Sayfa alt kenarına yaklaşıldığında yeni sayfa ekler
 */
function checkPageBreak(doc: jsPDF, neededHeight: number, currentY: number): number {
  const pageHeight = doc.internal.pageSize.height;
  const bottomMargin = 20;
  if (currentY + neededHeight > pageHeight - bottomMargin) {
    doc.addPage();
    return 14;
  }
  return currentY;
}

/**
 * Yatay bar chart çizer (bölüm karşılaştırması için)
 */
function drawHorizontalBarChart(
  doc: jsPDF,
  startY: number,
  items: Array<{ label: string; value: number; color: [number, number, number] }>,
  title: string,
): number {
  const pw = doc.internal.pageSize.width;
  const margin = 14;
  const barHeight = 7;
  const barGap = 3;
  const labelWidth = 55;
  const valueWidth = 25;
  const maxBarWidth = pw - margin * 2 - labelWidth - valueWidth - 5;

  // Başlık
  let y = checkPageBreak(doc, items.length * (barHeight + barGap) + 16, startY);
  setTextStyle(doc, 10, MTU.navy);
  doc.text(title, margin, y);
  y += 6;

  items.forEach((item) => {
    y = checkPageBreak(doc, barHeight + barGap + 2, y);

    // Label
    setTextStyle(doc, 7, MTU.gray);
    const labelText = item.label.length > 22 ? item.label.substring(0, 22) + '...' : item.label;
    doc.text(labelText, margin, y + barHeight / 2 + 1.5);

    // Bar arka plan
    doc.setFillColor(240, 241, 244);
    doc.roundedRect(margin + labelWidth, y, maxBarWidth, barHeight, 1.5, 1.5, 'F');

    // Bar dolgu
    const fillWidth = Math.max((item.value / 100) * maxBarWidth, 0);
    if (fillWidth > 0) {
      doc.setFillColor(...item.color);
      doc.roundedRect(margin + labelWidth, y, fillWidth, barHeight, 1.5, 1.5, 'F');
    }

    // Değer
    setTextStyle(doc, 7.5, MTU.navy);
    doc.text(`%${item.value.toFixed(1)}`, margin + labelWidth + maxBarWidth + 3, y + barHeight / 2 + 1.5);

    y += barHeight + barGap;
  });

  return y + 4;
}

/**
 * Sayı bazlı yatay bar chart çizer (risk dağılımı, öğrenci durumu vb.)
 */
function drawCountBarChart(
  doc: jsPDF,
  startY: number,
  items: Array<{ label: string; value: number; color: [number, number, number] }>,
  title: string,
): number {
  const pw = doc.internal.pageSize.width;
  const margin = 14;
  const barHeight = 7;
  const barGap = 3;
  const labelWidth = 55;
  const valueWidth = 25;
  const maxBarWidth = pw - margin * 2 - labelWidth - valueWidth - 5;
  const maxValue = Math.max(...items.map(i => i.value), 1);

  let y = checkPageBreak(doc, items.length * (barHeight + barGap) + 16, startY);
  setTextStyle(doc, 10, MTU.navy);
  doc.text(title, margin, y);
  y += 6;

  items.forEach((item) => {
    y = checkPageBreak(doc, barHeight + barGap + 2, y);

    setTextStyle(doc, 7, MTU.gray);
    const labelText = item.label.length > 22 ? item.label.substring(0, 22) + '...' : item.label;
    doc.text(labelText, margin, y + barHeight / 2 + 1.5);

    doc.setFillColor(240, 241, 244);
    doc.roundedRect(margin + labelWidth, y, maxBarWidth, barHeight, 1.5, 1.5, 'F');

    const fillWidth = Math.max((item.value / maxValue) * maxBarWidth, 0);
    if (fillWidth > 0) {
      doc.setFillColor(...item.color);
      doc.roundedRect(margin + labelWidth, y, fillWidth, barHeight, 1.5, 1.5, 'F');
    }

    setTextStyle(doc, 7.5, MTU.navy);
    doc.text(`${item.value}`, margin + labelWidth + maxBarWidth + 3, y + barHeight / 2 + 1.5);

    y += barHeight + barGap;
  });

  return y + 4;
}

/**
 * Fakülte Tam Kapsamlı PDF Raporu
 */
export async function exportFacultyCompleteReportPDF(
  report: FacultyCompleteReport,
  studentsAtRisk: StudentAtRiskDetail[],
): Promise<void> {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  registerFont(doc);
  const logo = await loadLogo();
  const pw = doc.internal.pageSize.width;

  // ═══════════════════════════════════════════
  // SAYFA 1: FAKÜLTE GENEL ÖZETİ
  // ═══════════════════════════════════════════

  let y = addPremiumHeader(doc, {
    title: 'Fakülte Tam Kapsamlı Yoklama Raporu',
    subtitle: report.facultyName,
    logo,
  });

  // KPI Kartları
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

  // Bölüm karşılaştırma bar chart
  if (report.departments.length > 0) {
    const chartItems = report.departments.map((d) => ({
      label: d.departmentName,
      value: d.attendanceRate,
      color: attendanceColor(d.attendanceRate),
    }));
    y = drawHorizontalBarChart(doc, y, chartItems, 'Bölüm Katılım Oranları');
  }

  // Bölüm özet tablosu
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

    // Bölüm başlık barı
    y = addSectionDivider(doc, `${dept.departmentName} Bölümü Detayları`, y);

    // Mini KPI kartları
    y = addPremiumCards(doc, y, [
      { label: 'Ders Sayısı', value: dept.courseCount, accent: MTU.turquoise },
      { label: 'Öğrenci', value: dept.studentCount, accent: MTU.navy },
      { label: 'Öğretmen', value: dept.teacherCount, accent: MTU.gold },
      { label: 'Oturum', value: dept.totalSessions, accent: MTU.orange },
      { label: 'Katılım', value: `%${dept.attendanceRate}`, accent: attendanceColor(dept.attendanceRate) },
      { label: 'Riskli', value: dept.studentsAtRisk, accent: MTU.error },
    ]);

    // Bölüm dersleri bar chart
    if (dept.courses.length > 0) {
      const courseChartItems = dept.courses.map((c) => ({
        label: `${c.courseCode} - ${c.courseName}`,
        value: c.attendanceRate,
        color: attendanceColor(c.attendanceRate),
      }));
      y = drawHorizontalBarChart(doc, y, courseChartItems.slice(0, 12), 'Ders Katılım Oranları');
    }

    // Ders tablosu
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

    // ── Her ders için oturum alt tablosu ──
    for (const course of dept.courses) {
      if (course.sessions.length === 0) continue;

      const sessionTableHeight = 12 + course.sessions.length * 7;
      y = checkPageBreak(doc, Math.min(sessionTableHeight, 60), y);

      // Ders başlığı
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

    // Bölüm bazlı risk bar chart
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

    // Riskli öğrenci tablosu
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
      `%${s.attendanceRate.toFixed(1)}`,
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
        // Risk seviyesi renklendirme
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
        // Kalan hak renklendirme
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

  // Footer tüm sayfalara
  addPremiumFooter(doc);

  const dateStr = new Date().toLocaleDateString('tr-TR').replace(/\./g, '-');
  doc.save(`MTU_Fakulte_Tam_Rapor_${dateStr}.pdf`);
}

// ═══════════════════════════════════════════════════════════════
// ALFAADMIN YARDIMCI FONKSİYONLAR
// ═══════════════════════════════════════════════════════════════

function safeFacultyName(f: { facultyName: string; facultyCode?: string }): string {
  return f.facultyName || f.facultyCode || 'İsimsiz Fakülte';
}

function translateRiskLevel(level: string): string {
  switch (level) {
    case 'Critical': return 'Kritik';
    case 'High': return 'Yüksek';
    case 'Medium': return 'Orta';
    case 'Low': return 'Düşük';
    default: return level;
  }
}

function translateSessionType(type: string): string {
  switch (type) {
    case 'Theoretical': return 'Teorik';
    case 'Practical': return 'Uygulamalı';
    case 'Both': return 'Her İkisi';
    default: return type;
  }
}

export function riskLevelColor(level: string): [number, number, number] {
  switch (level) {
    case 'Critical': return MTU.error;
    case 'High': return MTU.orange;
    case 'Medium': return MTU.warning;
    case 'Low': return MTU.success;
    default: return MTU.gray;
  }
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

  // ── Header ──
  let y = addPremiumHeader(doc, {
    title: 'Üniversite Yoklama Raporu',
    subtitle: `Genel Özet — ${summaryStats.totalFaculties} Fakülte · ${summaryStats.totalCourses} Ders · ${summaryStats.totalSessions} Oturum`,
    generatedBy: 'Rektör',
    logo,
  });

  // ── 6 KPI Kart ──
  y = addPremiumCards(doc, y + 2, [
    { label: 'Toplam Oturum', value: summaryStats.totalSessions, accent: MTU.turquoise },
    { label: 'Yoklama Kaydı', value: summaryStats.totalAttendanceRecords, accent: MTU.navy },
    { label: 'Katılım Oranı', value: `%${summaryStats.overallAttendanceRate.toFixed(1)}`, accent: attendanceColor(summaryStats.overallAttendanceRate) },
    { label: 'Devamsız Öğrenci', value: summaryStats.totalStudentsAtRisk, accent: summaryStats.totalStudentsAtRisk > 0 ? MTU.error : MTU.success },
    { label: 'Aktif Ders', value: summaryStats.totalCourses, accent: MTU.gold },
    { label: 'Fakülte Sayısı', value: summaryStats.totalFaculties, accent: MTU.orange },
  ]);

  // ── Fakülte Katılım Grafiği ──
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

  // ── Fakülte Özet Tablosu ──
  if (faculties.length > 0) {
    y = checkPageBreak(doc, 30, y);
    y = addSectionDivider(doc, 'Fakülte Özet Tablosu', y);

    autoTable(doc, {
      startY: y,
      head: [['#', 'Fakülte', 'Dekan', 'Bölüm', 'Ders', 'Öğretmen', 'Öğrenci', 'Oturum', 'Katılım', 'Devamsız']],
      body: faculties.map((f, i) => [
        i + 1,
        safeFacultyName(f),
        f.deanName || '-',
        f.departmentCount,
        f.courseCount,
        f.teacherCount,
        f.studentCount,
        f.totalSessions,
        `%${f.attendanceRate.toFixed(1)}`,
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

  // ── Ders Tablosu (ilk 20) ──
  if (coursesReport.length > 0) {
    const tableY = (doc as any).lastAutoTable?.finalY ?? y + 10;
    const needsNewPage = tableY > doc.internal.pageSize.height - 50;
    if (needsNewPage) doc.addPage();
    const startY2 = needsNewPage ? 14 : tableY + 6;

    const sectionY = addSectionDivider(doc, 'Ders Katılım Tablosu', startY2);

    autoTable(doc, {
      startY: sectionY,
      head: [['#', 'Kod', 'Ders Adı', 'Öğretmen', 'Bölüm', 'Tür', 'Öğrenci', 'Oturum', 'Katılım', 'Devamsız']],
      body: coursesReport.slice(0, 20).map((c, i) => [
        i + 1,
        c.courseCode,
        c.courseName,
        c.teacherName,
        c.departmentName,
        translateSessionType(c.courseType),
        c.studentCount,
        c.totalSessions,
        `%${c.attendanceRate.toFixed(1)}`,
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

  // ── Header ──
  let y = addPremiumHeader(doc, {
    title: 'Fakülte Katılım Raporu',
    subtitle: `${faculties.length} fakülte`,
    generatedBy: 'Rektör',
    logo,
  });

  // ── 3 KPI Kart ──
  y = addPremiumCards(doc, y + 2, [
    { label: 'Toplam Fakülte', value: faculties.length, accent: MTU.navy },
    { label: 'Ortalama Katılım', value: `%${avgRate.toFixed(1)}`, accent: attendanceColor(avgRate) },
    { label: 'Toplam Devamsız', value: totalRisk, accent: totalRisk > 0 ? MTU.error : MTU.success },
  ]);

  // ── Katılım Grafiği ──
  if (faculties.length > 0) {
    const sorted = [...faculties].sort((a, b) => b.attendanceRate - a.attendanceRate);
    y = drawHorizontalBarChart(doc, y + 2, sorted.map(f => ({
      label: safeFacultyName(f),
      value: f.attendanceRate,
      color: attendanceColor(f.attendanceRate),
    })), 'Fakülte Katılım Karşılaştırması');
  }

  // ── Detay Tablosu ──
  y = checkPageBreak(doc, 30, y);
  y = addSectionDivider(doc, 'Fakülte Detay Tablosu', y);

  autoTable(doc, {
    startY: y,
    head: [['#', 'Fakülte', 'Kod', 'Dekan', 'Bölüm', 'Ders', 'Öğrt.', 'Öğrenci', 'Oturum', 'Katılım', 'Devamsız', 'Aşan', 'Devam']],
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
      `%${f.attendanceRate.toFixed(1)}`,
      f.studentsAtRisk,
      f.studentsExceeded,
      f.studentsContinuing,
    ]),
    ...premiumTableDefaults(),
    styles: { ...premiumTableDefaults().styles, fontSize: 7 },
    columnStyles: {
      0: { cellWidth: 7, halign: 'center' },
      1: { cellWidth: 'auto' },
      2: { cellWidth: 12 },
      3: { cellWidth: 24 },
      4: { cellWidth: 12, halign: 'center' },
      5: { cellWidth: 12, halign: 'center' },
      6: { cellWidth: 12, halign: 'center' },
      7: { cellWidth: 16, halign: 'center' },
      8: { cellWidth: 14, halign: 'center' },
      9: { cellWidth: 16, halign: 'center' },
      10: { cellWidth: 14, halign: 'center' },
      11: { cellWidth: 12, halign: 'center' },
      12: { cellWidth: 14, halign: 'center' },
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

  // ── Devamsızlık Oranı Grafiği ──
  const riskFaculties = faculties.filter(f => f.studentCount > 0);
  if (riskFaculties.length > 0) {
    const riskY = (doc as any).lastAutoTable?.finalY ?? y + 30;
    const chartY = checkPageBreak(doc, riskFaculties.length * 10 + 20, riskY + 6);
    drawHorizontalBarChart(doc, chartY, riskFaculties.map(f => ({
      label: safeFacultyName(f),
      value: f.studentCount > 0 ? (f.studentsAtRisk / f.studentCount) * 100 : 0,
      color: MTU.error,
    })), 'Fakülte Devamsızlık Oranları (%)');
  }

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
  const doc = new jsPDF('l', 'mm', 'a4'); // Landscape
  registerFont(doc);
  const logo = await loadLogo();
  const { coursesReport } = data;

  const totalRisk = coursesReport.reduce((s, c) => s + c.studentsAtRisk, 0);
  const totalSessions = coursesReport.reduce((s, c) => s + c.totalSessions, 0);
  const avgRate = coursesReport.length > 0
    ? coursesReport.reduce((s, c) => s + c.attendanceRate, 0) / coursesReport.length : 0;

  // ── Header ──
  let y = addPremiumHeader(doc, {
    title: 'Ders Katılım Raporu',
    subtitle: `${coursesReport.length} ders`,
    generatedBy: 'Rektör',
    logo,
  });

  // ── 4 KPI Kart ──
  y = addPremiumCards(doc, y + 2, [
    { label: 'Toplam Ders', value: coursesReport.length, accent: MTU.navy },
    { label: 'Ortalama Katılım', value: `%${avgRate.toFixed(1)}`, accent: attendanceColor(avgRate) },
    { label: 'Toplam Devamsız', value: totalRisk, accent: totalRisk > 0 ? MTU.error : MTU.success },
    { label: 'Toplam Oturum', value: totalSessions, accent: MTU.turquoise },
  ]);

  // ── En Yüksek Katılımlı Dersler Grafiği ──
  const sorted = [...coursesReport].filter(c => c.totalSessions > 0);
  const topCourses = sorted.sort((a, b) => b.attendanceRate - a.attendanceRate).slice(0, 10);
  if (topCourses.length > 0) {
    y = drawHorizontalBarChart(doc, y + 2, topCourses.map(c => ({
      label: `${c.courseCode} - ${c.courseName}`,
      value: c.attendanceRate,
      color: attendanceColor(c.attendanceRate),
    })), 'En Yüksek Katılımlı Dersler');
  }

  // ── En Düşük Katılımlı Dersler Grafiği ──
  const bottomCourses = [...sorted].sort((a, b) => a.attendanceRate - b.attendanceRate).slice(0, 10);
  if (bottomCourses.length > 0 && (bottomCourses[0]?.attendanceRate ?? 100) < 80) {
    y = drawHorizontalBarChart(doc, y + 2, bottomCourses.map(c => ({
      label: `${c.courseCode} - ${c.courseName}`,
      value: c.attendanceRate,
      color: attendanceColor(c.attendanceRate),
    })), 'En Düşük Katılımlı Dersler');
  }

  // ── Ders Detay Tablosu ──
  y = checkPageBreak(doc, 30, y);
  y = addSectionDivider(doc, 'Ders Detay Tablosu', y);

  autoTable(doc, {
    startY: y,
    head: [['#', 'Ders Kodu', 'Ders Adı', 'Tür', 'Öğretmen', 'Bölüm', 'Öğrenci', 'Oturum', 'Katılım', 'Devamsız', 'Son Oturum']],
    body: coursesReport.map((c, i) => [
      i + 1,
      c.courseCode,
      c.courseName,
      translateSessionType(c.courseType),
      c.teacherName,
      c.departmentName,
      c.studentCount,
      c.totalSessions,
      `%${c.attendanceRate.toFixed(1)}`,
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

  // ── Header ──
  let y = addPremiumHeader(doc, {
    title: 'Fakülte Devamsızlık Özeti',
    subtitle: `${totalRisk} devamsız öğrenci`,
    generatedBy: 'Rektör',
    logo,
  });

  // ── 3 KPI Kart ──
  y = addPremiumCards(doc, y + 2, [
    { label: 'Toplam Devamsız', value: totalRisk, accent: totalRisk > 0 ? MTU.error : MTU.success },
    { label: 'Devamsızlık Oranı', value: `%${riskRate.toFixed(1)}`, accent: attendanceColor(100 - riskRate) },
    { label: 'Etkilenen Fakülte', value: affectedFaculties, accent: MTU.orange },
  ]);

  // ── Devamsızlık Grafiği ──
  const riskFaculties = faculties.filter(f => f.studentCount > 0);
  if (riskFaculties.length > 0) {
    y = drawHorizontalBarChart(doc, y + 2, riskFaculties.map(f => ({
      label: safeFacultyName(f),
      value: f.studentCount > 0 ? (f.studentsAtRisk / f.studentCount) * 100 : 0,
      color: MTU.error,
    })), 'Fakülte Devamsızlık Karşılaştırması (%)');
  }

  // ── Fakülte Devamsızlık Tablosu ──
  y = checkPageBreak(doc, 30, y);
  y = addSectionDivider(doc, 'Fakülte Devamsızlık Tablosu', y);

  autoTable(doc, {
    startY: y,
    head: [['#', 'Fakülte', 'Dekan', 'Toplam Öğrenci', 'Devamsız', 'Aşan', 'Devam Eden', 'Devamsızlık (%)']],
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

  // ── Devamsız Öğrenci Detay Tablosu ──
  if (studentsAtRisk.length > 0) {
    const detailY = (doc as any).lastAutoTable?.finalY ?? y + 30;
    const startY2 = checkPageBreak(doc, 30, detailY + 6);
    const sectionY = addSectionDivider(doc, 'Devamsız Öğrenci Detay Tablosu', startY2);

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
        `%${s.attendanceRate.toFixed(1)}`,
        translateRiskLevel(s.riskLevel),
      ]),
      ...premiumTableDefaults(),
      styles: { ...premiumTableDefaults().styles, fontSize: 7 },
      columnStyles: {
        0: { cellWidth: 7, halign: 'center' },
        1: { cellWidth: 18 },
        2: { cellWidth: 26 },
        3: { cellWidth: 24 },
        4: { cellWidth: 16 },
        5: { cellWidth: 'auto' },
        6: { cellWidth: 18 },
        7: { cellWidth: 14, halign: 'center' },
        8: { cellWidth: 16, halign: 'center' },
        9: { cellWidth: 12, halign: 'center' },
        10: { cellWidth: 16, halign: 'center' },
        11: { cellWidth: 16, halign: 'center' },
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
  doc.save(`Fakulte_Devamsizlik_Ozeti_${dateStr}.pdf`);
}

// ═══════════════════════════════════════════════════════════════
// ADMIN DERS RAPORU (Tüm dersler detaylı tablo)
// ═══════════════════════════════════════════════════════════════

export interface AdminCoursePDFData {
  departmentName: string;
  courses: Array<{
    courseCode: string;
    courseName: string;
    teacherName: string;
    courseType: string;
    enrolledStudentsCount: number;
    completedSessionsCount: number;
    totalSessionsCount: number;
    plannedTotalSessionsCount: number;
    attendanceRate: number;
    studentsAtRisk: number;
  }>;
}

export async function exportAdminCoursesPDF(data: AdminCoursePDFData): Promise<void> {
  const doc = new jsPDF('l', 'mm', 'a4');
  registerFont(doc);
  const logo = await loadLogo();

  const startY = addPremiumHeader(doc, {
    title: 'Ders Performans Raporu',
    subtitle: data.departmentName,
    generatedBy: 'Bölüm Yöneticisi',
    logo,
  });

  const totalStudents = data.courses.reduce((s, c) => s + c.enrolledStudentsCount, 0);
  const avgRate = data.courses.length > 0
    ? data.courses.reduce((s, c) => s + c.attendanceRate, 0) / data.courses.length : 0;
  const totalRisk = data.courses.reduce((s, c) => s + c.studentsAtRisk, 0);

  const cardsY = addPremiumCards(doc, startY + 2, [
    { label: 'Toplam Ders', value: data.courses.length, accent: MTU.turquoise },
    { label: 'Toplam Öğrenci', value: totalStudents, accent: MTU.navy },
    { label: 'Ort. Katılım', value: `%${avgRate.toFixed(1)}`, accent: attendanceColor(avgRate) },
    { label: 'Riskli Öğrenci', value: totalRisk, accent: totalRisk > 0 ? MTU.orange : MTU.success },
  ]);

  // Bar chart — Ders katılım karşılaştırması
  let chartEndY = cardsY + 4;
  if (data.courses.length > 0) {
    const chartItems = data.courses.map(c => ({
      label: `${c.courseCode} — ${c.courseName}`,
      value: c.attendanceRate,
      color: attendanceColor(c.attendanceRate),
    }));
    chartEndY = drawHorizontalBarChart(doc, chartEndY, chartItems, 'Ders Bazında Katılım Karşılaştırması');
  }

  const sectionY = addSectionDivider(doc, 'Ders Bazında Performans', chartEndY);

  const tableData = data.courses.map((c, i) => [
    (i + 1).toString(),
    c.courseCode,
    c.courseName,
    c.courseType === 'Theoretical' ? 'Teorik' : c.courseType === 'Practical' ? 'Uygulama' : 'Karma',
    c.teacherName,
    c.enrolledStudentsCount.toString(),
    `${c.completedSessionsCount}/${c.plannedTotalSessionsCount || c.totalSessionsCount}`,
    `%${c.attendanceRate.toFixed(1)}`,
    c.studentsAtRisk.toString(),
  ]);

  autoTable(doc, {
    startY: sectionY,
    head: [['#', 'Kod', 'Ders Adı', 'Tip', 'Öğretmen', 'Öğrenci', 'Oturum', 'Katılım', 'Risk']],
    body: tableData,
    ...premiumTableDefaults(),
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 22 },
      2: { cellWidth: 'auto' },
      3: { cellWidth: 22, halign: 'center' },
      4: { cellWidth: 40 },
      5: { cellWidth: 18, halign: 'center' },
      6: { cellWidth: 22, halign: 'center' },
      7: { cellWidth: 22, halign: 'center' },
      8: { cellWidth: 16, halign: 'center' },
    },
    didDrawCell: (cellData: any) => {
      // Katılım renklendirme
      if (cellData.column.index === 7 && cellData.section === 'body') {
        const num = parseFloat(String(cellData.cell.raw).replace('%', ''));
        if (!isNaN(num)) {
          cellData.cell.styles.textColor = attendanceColor(num);
          cellData.cell.styles.fontStyle = 'bold';
        }
      }
      // Risk renklendirme
      if (cellData.column.index === 8 && cellData.section === 'body') {
        const val = parseInt(String(cellData.cell.raw), 10);
        if (val > 0) {
          cellData.cell.styles.textColor = MTU.error;
          cellData.cell.styles.fontStyle = 'bold';
        } else {
          cellData.cell.styles.textColor = MTU.success;
        }
      }
      // Tip renklendirme
      if (cellData.column.index === 3 && cellData.section === 'body') {
        const text = String(cellData.cell.raw);
        if (text === 'Teorik') cellData.cell.styles.textColor = MTU.turquoise;
        else if (text === 'Uygulama') cellData.cell.styles.textColor = MTU.gold;
      }
    },
  });

  addPremiumFooter(doc);
  const dateStr = new Date().toLocaleDateString('tr-TR').replace(/\./g, '-');
  doc.save(`Ders_Raporu_${dateStr}.pdf`);
}

// ═══════════════════════════════════════════════════════════════
// ADMIN ÖĞRENCİ RAPORU (Tüm öğrenciler ders bazlı detaylı)
// ═══════════════════════════════════════════════════════════════

export interface AdminStudentPDFData {
  departmentName: string;
  courseStudentData: Array<{
    courseName: string;
    courseCode: string;
    students: Array<{
      studentNumber: string;
      studentName: string;
      totalSessions: number;
      attendedSessions: number;
      theoreticalAttendancePercentage: number;
      practicalAttendancePercentage: number;
      attendancePercentage: number;
      status: string;
      isAtRisk: boolean;
    }>;
  }>;
}

export async function exportAdminStudentsPDF(data: AdminStudentPDFData): Promise<void> {
  const doc = new jsPDF('l', 'mm', 'a4');
  registerFont(doc);
  const logo = await loadLogo();

  const allStudentIds = new Set<string>();
  let totalRisk = 0;
  let totalAttendance = 0;
  let totalCount = 0;
  data.courseStudentData.forEach(cd => {
    cd.students.forEach(s => {
      allStudentIds.add(s.studentNumber);
      if (s.isAtRisk) totalRisk++;
      totalAttendance += s.attendancePercentage;
      totalCount++;
    });
  });
  const avgAtt = totalCount > 0 ? totalAttendance / totalCount : 0;
  const successCount = totalCount - totalRisk;

  const startY = addPremiumHeader(doc, {
    title: 'Öğrenci Katılım Raporu',
    subtitle: data.departmentName,
    generatedBy: 'Bölüm Yöneticisi',
    logo,
  });

  const cardsY = addPremiumCards(doc, startY + 2, [
    { label: 'Toplam Öğrenci', value: allStudentIds.size, accent: MTU.navy },
    { label: 'Başarılı Kayıt', value: successCount, accent: MTU.success },
    { label: 'Riskli Kayıt', value: totalRisk, accent: MTU.orange },
    { label: 'Ort. Katılım', value: `%${avgAtt.toFixed(1)}`, accent: attendanceColor(avgAtt) },
  ]);

  let currentY = cardsY + 4;

  for (const courseData of data.courseStudentData) {
    if (courseData.students.length === 0) continue;

    // Check page space
    if (currentY > doc.internal.pageSize.height - 40) {
      doc.addPage();
      currentY = 20;
    }

    currentY = addSectionDivider(doc, `${courseData.courseCode} — ${courseData.courseName}`, currentY);

    // Mini chart — Öğrenci durum dağılımı
    const failedCount = courseData.students.filter(s => s.status === 'Kaldı').length;
    const riskyCount = courseData.students.filter(s => s.status === 'Riskli').length;
    const successfulCount = courseData.students.length - failedCount - riskyCount;
    if (courseData.students.length > 0) {
      currentY = drawCountBarChart(doc, currentY, [
        { label: 'Başarılı', value: successfulCount, color: MTU.success },
        { label: 'Riskli', value: riskyCount, color: MTU.orange },
        { label: 'Kaldı', value: failedCount, color: MTU.error },
      ], 'Öğrenci Durum Dağılımı');
    }

    const tableData = courseData.students.map((s, i) => [
      (i + 1).toString(),
      s.studentNumber,
      s.studentName,
      s.totalSessions.toString(),
      s.attendedSessions.toString(),
      `%${s.theoreticalAttendancePercentage.toFixed(1)}`,
      `%${s.practicalAttendancePercentage.toFixed(1)}`,
      `%${s.attendancePercentage.toFixed(1)}`,
      s.status || (s.isAtRisk ? 'Riskli' : 'Başarılı'),
    ]);

    autoTable(doc, {
      startY: currentY,
      head: [['#', 'Öğrenci No', 'Ad Soyad', 'Toplam', 'Katıldığı', 'Teorik %', 'Uygulama %', 'Genel %', 'Durum']],
      body: tableData,
      ...premiumTableDefaults(),
      columnStyles: {
        0: { cellWidth: 10, halign: 'center' },
        1: { cellWidth: 28 },
        2: { cellWidth: 'auto' },
        3: { cellWidth: 18, halign: 'center' },
        4: { cellWidth: 20, halign: 'center' },
        5: { cellWidth: 22, halign: 'center' },
        6: { cellWidth: 25, halign: 'center' },
        7: { cellWidth: 22, halign: 'center' },
        8: { cellWidth: 22, halign: 'center' },
      },
      didDrawCell: (cellData: any) => {
        // Katılım renklendirme (Teorik, Uygulama, Genel)
        if ([5, 6, 7].includes(cellData.column.index) && cellData.section === 'body') {
          const num = parseFloat(String(cellData.cell.raw).replace('%', ''));
          if (!isNaN(num)) {
            cellData.cell.styles.textColor = attendanceColor(num);
            cellData.cell.styles.fontStyle = 'bold';
          }
        }
        // Durum renklendirme
        if (cellData.column.index === 8 && cellData.section === 'body') {
          const text = String(cellData.cell.raw);
          if (text === 'Başarılı') cellData.cell.styles.textColor = MTU.success;
          else if (text === 'Riskli' || text === 'Risk') {
            cellData.cell.styles.textColor = MTU.orange;
            cellData.cell.styles.fontStyle = 'bold';
          } else {
            cellData.cell.styles.textColor = MTU.error;
            cellData.cell.styles.fontStyle = 'bold';
          }
        }
      },
    });

    currentY = (doc as any).lastAutoTable?.finalY + 8 || currentY + 40;
  }

  addPremiumFooter(doc);
  const dateStr = new Date().toLocaleDateString('tr-TR').replace(/\./g, '-');
  doc.save(`Ogrenci_Raporu_${dateStr}.pdf`);
}

// ═══════════════════════════════════════════════════════════════
// ADMIN RİSK RAPORU (Risk özet + detaylı öğrenci listesi)
// ═══════════════════════════════════════════════════════════════

export interface AdminRiskPDFData {
  departmentName: string;
  riskBreakdown: { total: number; critical: number; high: number; medium: number; low: number };
  students: Array<{
    studentNumber: string;
    studentName: string;
    departmentName: string;
    courseCode: string;
    courseName: string;
    sessionType: string;
    totalSessions: number;
    attendedSessions: number;
    remainingAbsences: number;
    attendanceRate: number;
    riskLevel: string;
  }>;
  coursesOverview?: Array<{
    courseCode: string;
    courseName: string;
    enrolledStudentsCount: number;
    studentsAtRisk: number;
    attendanceRate: number;
  }>;
}

export async function exportAdminRiskPDF(data: AdminRiskPDFData): Promise<void> {
  const doc = new jsPDF('p', 'mm', 'a4');
  registerFont(doc);
  const logo = await loadLogo();

  const startY = addPremiumHeader(doc, {
    title: 'Risk Analiz Raporu',
    subtitle: data.departmentName,
    generatedBy: 'Bölüm Yöneticisi',
    logo,
  });

  const rb = data.riskBreakdown;
  const cardsY = addPremiumCards(doc, startY + 2, [
    { label: 'Kritik Risk', value: rb.critical, accent: MTU.error },
    { label: 'Yüksek Risk', value: rb.high, accent: MTU.orange },
    { label: 'Orta Risk', value: rb.medium, accent: MTU.gold },
    { label: 'Düşük Risk', value: rb.low, accent: MTU.success },
    { label: 'Toplam Riskli', value: rb.total, accent: MTU.navy },
  ]);

  // Bar chart — Risk seviyesi dağılımı
  let riskChartEndY = cardsY + 4;
  if (rb.total > 0) {
    riskChartEndY = drawCountBarChart(doc, riskChartEndY, [
      { label: 'Kritik', value: rb.critical, color: MTU.error },
      { label: 'Yüksek', value: rb.high, color: MTU.orange },
      { label: 'Orta', value: rb.medium, color: MTU.gold },
      { label: 'Düşük', value: rb.low, color: MTU.success },
    ], 'Risk Seviyesi Dağılımı');
  }

  const riskLevelTr = (level: string) => {
    if (level === 'Critical') return 'Kritik';
    if (level === 'High') return 'Yüksek';
    if (level === 'Medium') return 'Orta';
    return 'Düşük';
  };
  const sessionTypeTr = (type: string) => {
    if (type === 'Theoretical') return 'Teorik';
    if (type === 'Practical') return 'Uygulama';
    return type;
  };

  // Öğrencileri ikiye ayır
  const riskyStudents = data.students.filter(s => s.remainingAbsences > 0 && s.remainingAbsences <= 2);
  const failedStudents = data.students.filter(s => s.remainingAbsences <= 0);

  const riskTableColumnStyles = {
    0: { cellWidth: 8, halign: 'center' as const },
    1: { cellWidth: 22 },
    2: { cellWidth: 32 },
    3: { cellWidth: 20 },
    4: { cellWidth: 18, halign: 'center' as const },
    5: { cellWidth: 14, halign: 'center' as const },
    6: { cellWidth: 16, halign: 'center' as const },
    7: { cellWidth: 14, halign: 'center' as const },
    8: { cellWidth: 16, halign: 'center' as const },
    9: { cellWidth: 18, halign: 'center' as const },
  };
  const riskDidDrawCell = (cellData: any) => {
    if (cellData.column.index === 8 && cellData.section === 'body') {
      const num = parseFloat(String(cellData.cell.raw).replace('%', ''));
      if (!isNaN(num)) {
        cellData.cell.styles.textColor = attendanceColor(num);
        cellData.cell.styles.fontStyle = 'bold';
      }
    }
    if (cellData.column.index === 9 && cellData.section === 'body') {
      const text = String(cellData.cell.raw);
      if (text === 'Kritik') { cellData.cell.styles.textColor = MTU.error; cellData.cell.styles.fontStyle = 'bold'; }
      else if (text === 'Yüksek') { cellData.cell.styles.textColor = MTU.orange; cellData.cell.styles.fontStyle = 'bold'; }
      else if (text === 'Orta') { cellData.cell.styles.textColor = MTU.gold; }
      else { cellData.cell.styles.textColor = MTU.success; }
    }
    if (cellData.column.index === 7 && cellData.section === 'body') {
      const val = parseInt(String(cellData.cell.raw), 10);
      if (val <= 0) { cellData.cell.styles.textColor = MTU.error; cellData.cell.styles.fontStyle = 'bold'; }
      else if (val <= 2) { cellData.cell.styles.textColor = MTU.orange; cellData.cell.styles.fontStyle = 'bold'; }
    }
  };
  const riskTableHead = [['#', 'No', 'Ad Soyad', 'Ders', 'Tür', 'Toplam', 'Katıldığı', 'Kalan', 'Oran', 'Seviye']];
  const mapStudentRow = (s: (typeof data.students)[0], i: number) => [
    (i + 1).toString(), s.studentNumber, s.studentName, s.courseCode,
    sessionTypeTr(s.sessionType), s.totalSessions.toString(),
    s.attendedSessions.toString(), s.remainingAbsences.toString(),
    `%${s.attendanceRate.toFixed(1)}`, riskLevelTr(s.riskLevel),
  ];

  let currentY = riskChartEndY;

  // Tablo 1: Riskli Öğrenciler (1-2 hak kalan)
  if (riskyStudents.length > 0) {
    currentY = addSectionDivider(doc, `Riskli Öğrenciler (${riskyStudents.length} kayıt)`, currentY);
    autoTable(doc, {
      startY: currentY,
      head: riskTableHead,
      body: riskyStudents.map(mapStudentRow),
      ...premiumTableDefaults(),
      styles: { ...premiumTableDefaults().styles, fontSize: 7.5 },
      headStyles: { ...premiumTableDefaults().headStyles, fillColor: MTU.orange },
      columnStyles: riskTableColumnStyles,
      didDrawCell: riskDidDrawCell,
    });
    currentY = (doc as any).lastAutoTable?.finalY + 8 || currentY + 40;
  }

  // Tablo 2: Devamsızlıktan Kalan Öğrenciler (hak ≤ 0)
  if (failedStudents.length > 0) {
    if (currentY > doc.internal.pageSize.height - 40) { doc.addPage(); currentY = 14; }
    currentY = addSectionDivider(doc, `Devamsızlıktan Kalan Öğrenciler (${failedStudents.length} kayıt)`, currentY);
    autoTable(doc, {
      startY: currentY,
      head: riskTableHead,
      body: failedStudents.map(mapStudentRow),
      ...premiumTableDefaults(),
      styles: { ...premiumTableDefaults().styles, fontSize: 7.5 },
      headStyles: { ...premiumTableDefaults().headStyles, fillColor: MTU.error },
      columnStyles: riskTableColumnStyles,
      didDrawCell: riskDidDrawCell,
    });
    currentY = (doc as any).lastAutoTable?.finalY + 8 || currentY + 40;
  }

  // Hiç öğrenci yoksa bilgi mesajı
  if (riskyStudents.length === 0 && failedStudents.length === 0) {
    currentY = addSectionDivider(doc, 'Risk Durumu', currentY);
    setTextStyle(doc, 10, MTU.success);
    doc.text('Riskli veya devamsızlıktan kalan öğrenci bulunmamaktadır.', 14, currentY + 6);
    currentY += 16;
  }

  // Tablo 3: Ders Bazında Risk Özeti
  if (data.coursesOverview && data.coursesOverview.length > 0) {
    if (currentY > doc.internal.pageSize.height - 40) { doc.addPage(); currentY = 14; }
    currentY = addSectionDivider(doc, 'Ders Bazında Risk Özeti', currentY);

    // Her ders için riskli ve kalan sayısını hesapla
    const courseRiskMap = new Map<string, { risky: number; failed: number }>();
    for (const s of data.students) {
      const key = s.courseCode;
      if (!courseRiskMap.has(key)) courseRiskMap.set(key, { risky: 0, failed: 0 });
      const entry = courseRiskMap.get(key)!;
      if (s.remainingAbsences <= 0) entry.failed++;
      else if (s.remainingAbsences <= 2) entry.risky++;
    }

    const courseTableData = data.coursesOverview.map((c, i) => {
      const counts = courseRiskMap.get(c.courseCode) || { risky: 0, failed: 0 };
      return [
        (i + 1).toString(),
        c.courseCode,
        c.courseName,
        c.enrolledStudentsCount.toString(),
        counts.risky.toString(),
        counts.failed.toString(),
        c.studentsAtRisk.toString(),
        `%${c.attendanceRate.toFixed(1)}`,
      ];
    });

    autoTable(doc, {
      startY: currentY,
      head: [['#', 'Kod', 'Ders Adı', 'Öğrenci', 'Riskli', 'Kalan', 'Toplam Risk', 'Katılım']],
      body: courseTableData,
      ...premiumTableDefaults(),
      columnStyles: {
        0: { cellWidth: 8, halign: 'center' },
        1: { cellWidth: 22 },
        2: { cellWidth: 'auto' },
        3: { cellWidth: 18, halign: 'center' },
        4: { cellWidth: 16, halign: 'center' },
        5: { cellWidth: 16, halign: 'center' },
        6: { cellWidth: 20, halign: 'center' },
        7: { cellWidth: 22, halign: 'center' },
      },
      didDrawCell: (cellData: any) => {
        if (cellData.column.index === 7 && cellData.section === 'body') {
          const num = parseFloat(String(cellData.cell.raw).replace('%', ''));
          if (!isNaN(num)) {
            cellData.cell.styles.textColor = attendanceColor(num);
            cellData.cell.styles.fontStyle = 'bold';
          }
        }
        // Riskli sütunu turuncu
        if (cellData.column.index === 4 && cellData.section === 'body') {
          const val = parseInt(String(cellData.cell.raw), 10);
          if (val > 0) { cellData.cell.styles.textColor = MTU.orange; cellData.cell.styles.fontStyle = 'bold'; }
        }
        // Kalan sütunu kırmızı
        if (cellData.column.index === 5 && cellData.section === 'body') {
          const val = parseInt(String(cellData.cell.raw), 10);
          if (val > 0) { cellData.cell.styles.textColor = MTU.error; cellData.cell.styles.fontStyle = 'bold'; }
        }
      },
    });
  }

  addPremiumFooter(doc);
  const dateStr = new Date().toLocaleDateString('tr-TR').replace(/\./g, '-');
  doc.save(`Risk_Raporu_${dateStr}.pdf`);
}

// ═══════════════════════════════════════════════════════════════
// ADMIN OTURUM RAPORU (Her ders için tüm oturumlar detaylı)
// ═══════════════════════════════════════════════════════════════

export interface AdminSessionPDFData {
  departmentName: string;
  courseSessions: Array<{
    courseName: string;
    courseCode: string;
    sessions: Array<{
      sessionDate: string;
      startTime: string;
      endTime: string;
      sessionType: string;
      classroomName: string;
      buildingName: string;
      attendedStudentsCount: number;
      enrolledStudentsCount: number;
      isCompleted: boolean;
    }>;
  }>;
}

export async function exportAdminSessionsPDF(data: AdminSessionPDFData): Promise<void> {
  const doc = new jsPDF('l', 'mm', 'a4');
  registerFont(doc);
  const logo = await loadLogo();

  const allSessions = data.courseSessions.flatMap(cs => cs.sessions);
  const completed = allSessions.filter(s => s.isCompleted).length;
  const theoretical = allSessions.filter(s => s.sessionType === 'Theoretical').length;
  const practical = allSessions.filter(s => s.sessionType === 'Practical').length;

  const startY = addPremiumHeader(doc, {
    title: 'Oturum Raporu',
    subtitle: data.departmentName,
    generatedBy: 'Bölüm Yöneticisi',
    logo,
  });

  const cardsY = addPremiumCards(doc, startY + 2, [
    { label: 'Toplam Oturum', value: allSessions.length, accent: MTU.navy },
    { label: 'Tamamlanan', value: completed, accent: MTU.success },
    { label: 'Teorik Oturum', value: theoretical, accent: MTU.turquoise },
    { label: 'Uygulama Oturum', value: practical, accent: MTU.gold },
  ]);

  let currentY = cardsY + 4;

  for (const courseData of data.courseSessions) {
    if (courseData.sessions.length === 0) continue;

    if (currentY > doc.internal.pageSize.height - 40) {
      doc.addPage();
      currentY = 20;
    }

    currentY = addSectionDivider(doc, `${courseData.courseCode} — ${courseData.courseName}`, currentY);

    // Mini chart — Son oturumların katılım trendi
    const last5 = courseData.sessions.slice(-5);
    if (last5.length > 0) {
      const trendItems = last5.map(s => {
        const r = s.enrolledStudentsCount > 0
          ? (s.attendedStudentsCount / s.enrolledStudentsCount) * 100 : 0;
        const dateLabel = new Date(s.sessionDate).toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit' });
        return { label: dateLabel, value: r, color: attendanceColor(r) };
      });
      currentY = drawHorizontalBarChart(doc, currentY, trendItems, 'Son Oturumlar Katılım Trendi');
    }

    const tableData = courseData.sessions.map((s, i) => {
      const rate = s.enrolledStudentsCount > 0
        ? (s.attendedStudentsCount / s.enrolledStudentsCount) * 100 : 0;
      return [
        (i + 1).toString(),
        new Date(s.sessionDate).toLocaleDateString('tr-TR'),
        `${s.startTime} - ${s.endTime}`,
        s.sessionType === 'Theoretical' ? 'Teorik' : 'Uygulama',
        s.classroomName,
        s.buildingName || '-',
        `${s.attendedStudentsCount}/${s.enrolledStudentsCount}`,
        `%${rate.toFixed(1)}`,
        s.isCompleted ? 'Tamamlandı' : 'Aktif',
      ];
    });

    autoTable(doc, {
      startY: currentY,
      head: [['#', 'Tarih', 'Saat', 'Tip', 'Sınıf', 'Bina', 'Katılım', 'Oran', 'Durum']],
      body: tableData,
      ...premiumTableDefaults(),
      columnStyles: {
        0: { cellWidth: 10, halign: 'center' },
        1: { cellWidth: 28 },
        2: { cellWidth: 30 },
        3: { cellWidth: 22, halign: 'center' },
        4: { cellWidth: 'auto' },
        5: { cellWidth: 30 },
        6: { cellWidth: 25, halign: 'center' },
        7: { cellWidth: 20, halign: 'center' },
        8: { cellWidth: 24, halign: 'center' },
      },
      didDrawCell: (cellData: any) => {
        // Oran renklendirme
        if (cellData.column.index === 7 && cellData.section === 'body') {
          const num = parseFloat(String(cellData.cell.raw).replace('%', ''));
          if (!isNaN(num)) {
            cellData.cell.styles.textColor = attendanceColor(num);
            cellData.cell.styles.fontStyle = 'bold';
          }
        }
        // Tip renklendirme
        if (cellData.column.index === 3 && cellData.section === 'body') {
          const text = String(cellData.cell.raw);
          if (text === 'Teorik') cellData.cell.styles.textColor = MTU.turquoise;
          else if (text === 'Uygulama') cellData.cell.styles.textColor = MTU.gold;
        }
        // Durum renklendirme
        if (cellData.column.index === 8 && cellData.section === 'body') {
          const text = String(cellData.cell.raw);
          if (text === 'Tamamlandı') cellData.cell.styles.textColor = MTU.success;
          else cellData.cell.styles.textColor = MTU.orange;
        }
      },
    });

    currentY = (doc as any).lastAutoTable?.finalY + 8 || currentY + 40;
  }

  addPremiumFooter(doc);
  const dateStr = new Date().toLocaleDateString('tr-TR').replace(/\./g, '-');
  doc.save(`Oturum_Raporu_${dateStr}.pdf`);
}

// ═══════════════════════════════════════════════════════════════
// ADMIN GENEL RAPOR (Master - Tüm Raporları Kapsayan Çok Sayfalı)
// ═══════════════════════════════════════════════════════════════

export interface AdminGeneralPDFData {
  departmentName: string;
  summary: {
    totalCourses: number;
    totalStudents: number;
    totalTeachers: number;
    totalSessions: number;
    attendanceRate: number;
    studentsAtRisk: number;
  };
  courses: Array<{
    courseCode: string;
    courseName: string;
    teacherName: string;
    courseType: string;
    enrolledStudentsCount: number;
    completedSessionsCount: number;
    totalSessionsCount: number;
    plannedTotalSessionsCount: number;
    attendanceRate: number;
    studentsAtRisk: number;
  }>;
  courseStudentData: Array<{
    courseName: string;
    courseCode: string;
    students: Array<{
      studentNumber: string;
      studentName: string;
      totalSessions: number;
      attendedSessions: number;
      theoreticalAttendancePercentage: number;
      practicalAttendancePercentage: number;
      attendancePercentage: number;
      status: string;
      isAtRisk: boolean;
    }>;
  }>;
  riskBreakdown: { total: number; critical: number; high: number; medium: number; low: number };
  studentsAtRisk: Array<{
    studentNumber: string;
    studentName: string;
    departmentName: string;
    courseCode: string;
    courseName: string;
    sessionType: string;
    totalSessions: number;
    attendedSessions: number;
    remainingAbsences: number;
    attendanceRate: number;
    riskLevel: string;
  }>;
  courseSessions: Array<{
    courseName: string;
    courseCode: string;
    sessions: Array<{
      sessionDate: string;
      startTime: string;
      endTime: string;
      sessionType: string;
      classroomName: string;
      buildingName: string;
      attendedStudentsCount: number;
      enrolledStudentsCount: number;
      isCompleted: boolean;
    }>;
  }>;
}

export async function exportAdminGeneralPDF(data: AdminGeneralPDFData): Promise<void> {
  const doc = new jsPDF('l', 'mm', 'a4');
  registerFont(doc);
  const logo = await loadLogo();

  // ── SAYFA 1: Bölüm Genel Özeti ──────────────────────────────

  const startY = addPremiumHeader(doc, {
    title: 'Bölüm Genel Raporu',
    subtitle: data.departmentName,
    generatedBy: 'Bölüm Yöneticisi',
    logo,
  });

  const s = data.summary;
  const cardsY = addPremiumCards(doc, startY + 2, [
    { label: 'Toplam Ders', value: s.totalCourses, accent: MTU.turquoise },
    { label: 'Toplam Öğrenci', value: s.totalStudents, accent: MTU.navy },
    { label: 'Toplam Öğretmen', value: s.totalTeachers, accent: MTU.gold },
    { label: 'Toplam Oturum', value: s.totalSessions, accent: MTU.success },
    { label: 'Katılım Oranı', value: `%${s.attendanceRate.toFixed(1)}`, accent: attendanceColor(s.attendanceRate) },
    { label: 'Riskli Öğrenci', value: s.studentsAtRisk, accent: s.studentsAtRisk > 0 ? MTU.orange : MTU.success },
  ]);

  // Bar chart — Ders katılım karşılaştırması
  let y = cardsY + 4;
  if (data.courses.length > 0) {
    const chartItems = data.courses.map(c => ({
      label: `${c.courseCode} — ${c.courseName}`,
      value: c.attendanceRate,
      color: attendanceColor(c.attendanceRate),
    }));
    y = drawHorizontalBarChart(doc, y, chartItems, 'Ders Bazında Katılım Karşılaştırması');
  }

  // Bar chart — Risk seviyesi dağılımı
  const rb = data.riskBreakdown;
  if (rb.total > 0) {
    y = drawCountBarChart(doc, y, [
      { label: 'Kritik', value: rb.critical, color: MTU.error },
      { label: 'Yüksek', value: rb.high, color: MTU.orange },
      { label: 'Orta', value: rb.medium, color: MTU.gold },
      { label: 'Düşük', value: rb.low, color: MTU.success },
    ], 'Risk Seviyesi Dağılımı');
  }

  // ── SAYFA 2: Ders Performans Detayı ──────────────────────────

  doc.addPage();
  y = addSectionDivider(doc, 'Ders Performans Özeti', 14);

  const courseTableData = data.courses.map((c, i) => [
    (i + 1).toString(),
    c.courseCode,
    c.courseName,
    c.courseType === 'Theoretical' ? 'Teorik' : c.courseType === 'Practical' ? 'Uygulama' : 'Karma',
    c.teacherName,
    c.enrolledStudentsCount.toString(),
    `${c.completedSessionsCount}/${c.plannedTotalSessionsCount || c.totalSessionsCount}`,
    `%${c.attendanceRate.toFixed(1)}`,
    c.studentsAtRisk.toString(),
  ]);

  autoTable(doc, {
    startY: y,
    head: [['#', 'Kod', 'Ders Adı', 'Tip', 'Öğretmen', 'Öğrenci', 'Oturum', 'Katılım', 'Risk']],
    body: courseTableData,
    ...premiumTableDefaults(),
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 22 },
      2: { cellWidth: 'auto' },
      3: { cellWidth: 22, halign: 'center' },
      4: { cellWidth: 40 },
      5: { cellWidth: 18, halign: 'center' },
      6: { cellWidth: 22, halign: 'center' },
      7: { cellWidth: 22, halign: 'center' },
      8: { cellWidth: 16, halign: 'center' },
    },
    didDrawCell: (cellData: any) => {
      if (cellData.column.index === 7 && cellData.section === 'body') {
        const num = parseFloat(String(cellData.cell.raw).replace('%', ''));
        if (!isNaN(num)) {
          cellData.cell.styles.textColor = attendanceColor(num);
          cellData.cell.styles.fontStyle = 'bold';
        }
      }
      if (cellData.column.index === 8 && cellData.section === 'body') {
        const val = parseInt(String(cellData.cell.raw), 10);
        if (val > 0) {
          cellData.cell.styles.textColor = MTU.error;
          cellData.cell.styles.fontStyle = 'bold';
        } else {
          cellData.cell.styles.textColor = MTU.success;
        }
      }
    },
  });

  // ── SAYFA 3+: Öğrenci Katılım Detayı ──────────────────────────

  y = (doc as any).lastAutoTable?.finalY + 8 || 20;

  for (const courseData of data.courseStudentData) {
    if (courseData.students.length === 0) continue;

    if (y > doc.internal.pageSize.height - 40) {
      doc.addPage();
      y = 14;
    }

    y = addSectionDivider(doc, `${courseData.courseCode} — ${courseData.courseName}`, y);

    // Mini chart — Öğrenci durum dağılımı
    const failedC = courseData.students.filter(st => st.status === 'Kaldı').length;
    const riskyC = courseData.students.filter(st => st.status === 'Riskli').length;
    const successC = courseData.students.length - failedC - riskyC;
    if (courseData.students.length > 0) {
      y = drawCountBarChart(doc, y, [
        { label: 'Başarılı', value: successC, color: MTU.success },
        { label: 'Riskli', value: riskyC, color: MTU.orange },
        { label: 'Kaldı', value: failedC, color: MTU.error },
      ], 'Öğrenci Durum Dağılımı');
    }

    const stuTableData = courseData.students.map((st, i) => [
      (i + 1).toString(),
      st.studentNumber,
      st.studentName,
      `%${st.theoreticalAttendancePercentage.toFixed(1)}`,
      `%${st.practicalAttendancePercentage.toFixed(1)}`,
      `%${st.attendancePercentage.toFixed(1)}`,
      st.status || (st.isAtRisk ? 'Riskli' : 'Başarılı'),
    ]);

    autoTable(doc, {
      startY: y,
      head: [['#', 'Öğrenci No', 'Ad Soyad', 'Teorik %', 'Uygulama %', 'Genel %', 'Durum']],
      body: stuTableData,
      ...premiumTableDefaults(),
      columnStyles: {
        0: { cellWidth: 10, halign: 'center' },
        1: { cellWidth: 28 },
        2: { cellWidth: 'auto' },
        3: { cellWidth: 25, halign: 'center' },
        4: { cellWidth: 28, halign: 'center' },
        5: { cellWidth: 25, halign: 'center' },
        6: { cellWidth: 22, halign: 'center' },
      },
      didDrawCell: (cellData: any) => {
        if ([3, 4, 5].includes(cellData.column.index) && cellData.section === 'body') {
          const num = parseFloat(String(cellData.cell.raw).replace('%', ''));
          if (!isNaN(num)) {
            cellData.cell.styles.textColor = attendanceColor(num);
            cellData.cell.styles.fontStyle = 'bold';
          }
        }
        if (cellData.column.index === 6 && cellData.section === 'body') {
          const text = String(cellData.cell.raw);
          if (text === 'Başarılı') cellData.cell.styles.textColor = MTU.success;
          else if (text === 'Riskli' || text === 'Risk') {
            cellData.cell.styles.textColor = MTU.orange;
            cellData.cell.styles.fontStyle = 'bold';
          } else {
            cellData.cell.styles.textColor = MTU.error;
            cellData.cell.styles.fontStyle = 'bold';
          }
        }
      },
    });

    y = (doc as any).lastAutoTable?.finalY + 8 || y + 40;
  }

  // ── SAYFA N: Risk Analizi ──────────────────────────────────

  const riskyStudents = data.studentsAtRisk.filter(st => st.remainingAbsences > 0 && st.remainingAbsences <= 2);
  const failedStudents = data.studentsAtRisk.filter(st => st.remainingAbsences <= 0);

  const riskLevelTr = (level: string) => {
    if (level === 'Critical') return 'Kritik';
    if (level === 'High') return 'Yüksek';
    if (level === 'Medium') return 'Orta';
    return 'Düşük';
  };
  const sessionTypeTr = (type: string) => {
    if (type === 'Theoretical') return 'Teorik';
    if (type === 'Practical') return 'Uygulama';
    return type;
  };

  if (riskyStudents.length > 0) {
    doc.addPage();
    y = addSectionDivider(doc, 'Riskli Öğrenciler (1-2 Hak Kalan)', 14);

    const riskyTableData = riskyStudents.map((st, i) => [
      (i + 1).toString(), st.studentNumber, st.studentName,
      st.courseCode, sessionTypeTr(st.sessionType),
      st.totalSessions.toString(), st.attendedSessions.toString(),
      st.remainingAbsences.toString(), `%${st.attendanceRate.toFixed(1)}`,
      riskLevelTr(st.riskLevel),
    ]);

    autoTable(doc, {
      startY: y,
      head: [['#', 'No', 'Ad Soyad', 'Ders', 'Tür', 'Toplam', 'Katıldığı', 'Kalan', 'Oran', 'Seviye']],
      body: riskyTableData,
      ...premiumTableDefaults(),
      styles: { ...premiumTableDefaults().styles, fontSize: 7.5 },
      headStyles: { ...premiumTableDefaults().headStyles, fillColor: MTU.orange },
      columnStyles: {
        0: { cellWidth: 8, halign: 'center' },
        1: { cellWidth: 22 }, 2: { cellWidth: 'auto' },
        3: { cellWidth: 20 }, 4: { cellWidth: 18, halign: 'center' },
        5: { cellWidth: 14, halign: 'center' }, 6: { cellWidth: 16, halign: 'center' },
        7: { cellWidth: 14, halign: 'center' }, 8: { cellWidth: 16, halign: 'center' },
        9: { cellWidth: 18, halign: 'center' },
      },
    });
    y = (doc as any).lastAutoTable?.finalY + 8 || y + 40;
  }

  if (failedStudents.length > 0) {
    if (y > doc.internal.pageSize.height - 40) { doc.addPage(); y = 14; }
    y = addSectionDivider(doc, 'Devamsızlıktan Kalan Öğrenciler', y);

    const failedTableData = failedStudents.map((st, i) => [
      (i + 1).toString(), st.studentNumber, st.studentName,
      st.courseCode, sessionTypeTr(st.sessionType),
      st.totalSessions.toString(), st.attendedSessions.toString(),
      st.remainingAbsences.toString(), `%${st.attendanceRate.toFixed(1)}`,
      riskLevelTr(st.riskLevel),
    ]);

    autoTable(doc, {
      startY: y,
      head: [['#', 'No', 'Ad Soyad', 'Ders', 'Tür', 'Toplam', 'Katıldığı', 'Kalan', 'Oran', 'Seviye']],
      body: failedTableData,
      ...premiumTableDefaults(),
      styles: { ...premiumTableDefaults().styles, fontSize: 7.5 },
      headStyles: { ...premiumTableDefaults().headStyles, fillColor: MTU.error },
      columnStyles: {
        0: { cellWidth: 8, halign: 'center' },
        1: { cellWidth: 22 }, 2: { cellWidth: 'auto' },
        3: { cellWidth: 20 }, 4: { cellWidth: 18, halign: 'center' },
        5: { cellWidth: 14, halign: 'center' }, 6: { cellWidth: 16, halign: 'center' },
        7: { cellWidth: 14, halign: 'center' }, 8: { cellWidth: 16, halign: 'center' },
        9: { cellWidth: 18, halign: 'center' },
      },
    });
    y = (doc as any).lastAutoTable?.finalY + 8 || y + 40;
  }

  // ── SAYFA SON: Oturum Özeti ──────────────────────────────────

  for (const cs of data.courseSessions) {
    if (cs.sessions.length === 0) continue;

    if (y > doc.internal.pageSize.height - 40) { doc.addPage(); y = 14; }
    y = addSectionDivider(doc, `${cs.courseCode} — ${cs.courseName} (Oturumlar)`, y);

    const sessTableData = cs.sessions.map((ses, i) => {
      const rate = ses.enrolledStudentsCount > 0
        ? (ses.attendedStudentsCount / ses.enrolledStudentsCount) * 100 : 0;
      return [
        (i + 1).toString(),
        new Date(ses.sessionDate).toLocaleDateString('tr-TR'),
        `${ses.startTime} - ${ses.endTime}`,
        ses.sessionType === 'Theoretical' ? 'Teorik' : 'Uygulama',
        ses.classroomName,
        `${ses.attendedStudentsCount}/${ses.enrolledStudentsCount}`,
        `%${rate.toFixed(1)}`,
      ];
    });

    autoTable(doc, {
      startY: y,
      head: [['#', 'Tarih', 'Saat', 'Tip', 'Sınıf', 'Katılım', 'Oran']],
      body: sessTableData,
      ...premiumTableDefaults(),
      columnStyles: {
        0: { cellWidth: 10, halign: 'center' },
        1: { cellWidth: 28 },
        2: { cellWidth: 30 },
        3: { cellWidth: 22, halign: 'center' },
        4: { cellWidth: 'auto' },
        5: { cellWidth: 25, halign: 'center' },
        6: { cellWidth: 20, halign: 'center' },
      },
      didDrawCell: (cellData: any) => {
        if (cellData.column.index === 6 && cellData.section === 'body') {
          const num = parseFloat(String(cellData.cell.raw).replace('%', ''));
          if (!isNaN(num)) {
            cellData.cell.styles.textColor = attendanceColor(num);
            cellData.cell.styles.fontStyle = 'bold';
          }
        }
      },
    });

    y = (doc as any).lastAutoTable?.finalY + 8 || y + 40;
  }

  addPremiumFooter(doc);
  const dateStr = new Date().toLocaleDateString('tr-TR').replace(/\./g, '-');
  doc.save(`Genel_Rapor_${dateStr}.pdf`);
}
