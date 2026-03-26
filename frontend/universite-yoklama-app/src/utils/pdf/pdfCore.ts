// ═══════════════════════════════════════════════════════════════
// PDF CORE — Paylaşılan altyapı
// MTÜ renkleri, font, header/footer, kartlar, tablo stilleri,
// grafik çiziciler, çeviri yardımcıları
// ═══════════════════════════════════════════════════════════════

import jsPDF from 'jspdf';
import { ROBOTO_REGULAR_BASE64 } from '../turkishFont';

// ═══════════════════════════════════════════════════════════════
// MTÜ KURUMSAL RENKLER
// ═══════════════════════════════════════════════════════════════

export const MTU = {
  navy:       [38, 47, 89]    as [number, number, number],
  navyDark:   [14, 17, 35]    as [number, number, number],
  turquoise:  [18, 167, 205]  as [number, number, number],
  turqLight:  [232, 247, 251] as [number, number, number],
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

export function attendanceColor(rate: number): [number, number, number] {
  if (rate >= 80) return MTU.success;
  if (rate >= 60) return MTU.turquoise;
  if (rate >= 40) return MTU.warning;
  return MTU.error;
}

export const CARD_ACCENTS: [number, number, number][] = [
  MTU.turquoise, MTU.navy, MTU.success, MTU.gold, MTU.orange, MTU.error,
];

// ═══════════════════════════════════════════════════════════════
// FONT & METİN YARDIMCILARI
// ═══════════════════════════════════════════════════════════════

export function registerFont(doc: jsPDF): void {
  doc.addFileToVFS('Roboto-Regular.ttf', ROBOTO_REGULAR_BASE64);
  doc.addFont('Roboto-Regular.ttf', 'Roboto', 'normal');
  doc.addFont('Roboto-Regular.ttf', 'Roboto', 'bold');
  doc.setFont('Roboto', 'normal');
}

/** Null-safe .toFixed(1) — external data may have undefined/null rates */
export function safeRate(val: number | undefined | null): string {
  return (val ?? 0).toFixed(1);
}

/** Font + size + color'ı tek çağrıda set eder. */
export function setTextStyle(doc: jsPDF, size: number, color?: [number, number, number]): void {
  doc.setFontSize(size);
  doc.setFont('Roboto', 'normal');
  if (color) doc.setTextColor(...color);
}

// ═══════════════════════════════════════════════════════════════
// LOGO (async, cached)
// ═══════════════════════════════════════════════════════════════

let _logoCache: string | null = null;

export async function loadLogo(): Promise<string | null> {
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

export interface HeaderOpts {
  title: string;
  subtitle?: string;
  generatedBy?: string;
  logo?: string | null;
}

export function addPremiumHeader(doc: jsPDF, opts: HeaderOpts): number {
  const pw = doc.internal.pageSize.width;
  const logo = opts.logo;

  const logoX = 14;
  const logoY = 8;
  const logoSize = 18;
  const textX = logo ? logoX + logoSize + 4 : 14;

  if (logo) {
    try {
      doc.addImage(logo, 'PNG', logoX, logoY, logoSize, logoSize);
    } catch { /* logo yüklenemezse devam et */ }
  }

  setTextStyle(doc, 14, MTU.navy);
  doc.text('MALATYA TURGUT ÖZAL ÜNİVERSİTESİ', textX, 15);

  setTextStyle(doc, 9, MTU.turquoise);
  doc.text('Yoklama Yönetim Sistemi', textX, 21);

  const barY = 28;
  const barH = 8;
  doc.setFillColor(...MTU.navy);
  doc.rect(0, barY, pw, barH, 'F');

  doc.setDrawColor(...MTU.gold);
  doc.setLineWidth(0.8);
  doc.line(0, barY + barH, pw, barY + barH);

  let y = barY + barH + 7;

  setTextStyle(doc, 13, MTU.navy);
  doc.text(opts.title, 14, y);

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

  doc.setDrawColor(...MTU.turquoise);
  doc.setLineWidth(0.3);
  doc.line(14, y, pw - 14, y);

  return y + 4;
}

// ═══════════════════════════════════════════════════════════════
// SECTION DIVIDER
// ═══════════════════════════════════════════════════════════════

export function addSectionDivider(doc: jsPDF, title: string, startY: number): number {
  const pw = doc.internal.pageSize.width;

  doc.setFillColor(...MTU.navy);
  doc.rect(14, startY, pw - 28, 9, 'F');

  setTextStyle(doc, 11, MTU.white);
  doc.text(title, 20, startY + 6.5);

  doc.setDrawColor(...MTU.gold);
  doc.setLineWidth(0.6);
  doc.line(14, startY + 9, pw - 14, startY + 9);

  return startY + 14;
}

// ═══════════════════════════════════════════════════════════════
// PREMIUM SUMMARY CARDS
// ═══════════════════════════════════════════════════════════════

export function addPremiumCards(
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
    const accent = card.accent || CARD_ACCENTS[i % CARD_ACCENTS.length]!;

    doc.setFillColor(...MTU.grayLight);
    doc.roundedRect(x, y, cardW, cardH, 2, 2, 'F');

    doc.setFillColor(...accent);
    doc.roundedRect(x, y, accentW, cardH, 2, 0, 'F');
    doc.rect(x + 1.5, y, 1, cardH, 'F');

    setTextStyle(doc, 15, MTU.navy);
    doc.text(String(card.value), x + accentW + 5, y + 10);

    setTextStyle(doc, 7.5, MTU.gray);
    doc.text(card.label, x + accentW + 5, y + 17);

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

export function addPremiumFooter(doc: jsPDF): void {
  const count = doc.getNumberOfPages();
  const pw = doc.internal.pageSize.width;
  const ph = doc.internal.pageSize.height;

  const dateStr = new Date().toLocaleDateString('tr-TR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });

  for (let i = 1; i <= count; i++) {
    doc.setPage(i);

    doc.setDrawColor(...MTU.gold);
    doc.setLineWidth(0.3);
    doc.line(14, ph - 14, pw - 14, ph - 14);

    setTextStyle(doc, 7, MTU.turquoise);
    doc.text('MTÜ Yoklama Sistemi', 14, ph - 9);

    doc.setTextColor(...MTU.gray);
    doc.text(dateStr, pw / 2, ph - 9, { align: 'center' });

    doc.setTextColor(...MTU.gray);
    doc.text(`Sayfa ${i} / ${count}`, pw - 14, ph - 9, { align: 'right' });
  }
}

// ═══════════════════════════════════════════════════════════════
// PREMIUM TABLE DEFAULTS
// ═══════════════════════════════════════════════════════════════

export function premiumTableDefaults() {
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

export function attendanceCellHook(colIndex: number) {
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
// SAYFA KONTROLÜ
// ═══════════════════════════════════════════════════════════════

export function checkPageBreak(doc: jsPDF, neededHeight: number, currentY: number): number {
  const pageHeight = doc.internal.pageSize.height;
  const bottomMargin = 20;
  if (currentY + neededHeight > pageHeight - bottomMargin) {
    doc.addPage();
    return 14;
  }
  return currentY;
}

// ═══════════════════════════════════════════════════════════════
// GRAFİK ÇİZİCİLER
// ═══════════════════════════════════════════════════════════════

export function drawHorizontalBarChart(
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

    const fillWidth = Math.max((item.value / 100) * maxBarWidth, 0);
    if (fillWidth > 0) {
      doc.setFillColor(...item.color);
      doc.roundedRect(margin + labelWidth, y, fillWidth, barHeight, 1.5, 1.5, 'F');
    }

    setTextStyle(doc, 7.5, MTU.navy);
    doc.text(`%${item.value.toFixed(1)}`, margin + labelWidth + maxBarWidth + 3, y + barHeight / 2 + 1.5);

    y += barHeight + barGap;
  });

  return y + 4;
}

export function drawCountBarChart(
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

// ═══════════════════════════════════════════════════════════════
// ÇEVİRİ & YARDIMCI FONKSİYONLAR
// ═══════════════════════════════════════════════════════════════

export function safeFacultyName(f: { facultyName: string; facultyCode?: string }): string {
  return f.facultyName || f.facultyCode || 'İsimsiz Fakülte';
}

export function translateRiskLevel(level: string): string {
  switch (level) {
    case 'Critical': return 'Kritik';
    case 'High': return 'Yüksek';
    case 'Medium': return 'Orta';
    case 'Low': return 'Düşük';
    default: return level;
  }
}

export function translateSessionType(type: string): string {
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
