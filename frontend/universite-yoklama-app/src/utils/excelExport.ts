import { getNow } from '@/utils/timeUtils';

import * as XLSX from 'xlsx-js-style';


const C = {
  navy: '262F59',
  turquoise: '12A7CD',
  turquoiseLight: 'E8F7FB',
  gold: 'B99C71',
  goldLight: 'F9F6F1',
  orange: 'EF7F1A',
  success: '10B981',
  warning: 'F59E0B',
  error: 'EF4444',
  white: 'FFFFFF',
  grayBg: 'F7F7F7',
  grayBorder: 'C8C8C8',
  grayText: '727271',
};



export function safeFacultyName(f: { facultyName: string; facultyCode?: string }): string {
  return f.facultyName || f.facultyCode || 'İsimsiz Fakülte';
}


export function attendanceExcelColor(rate: number): string {
  if (rate >= 80) return C.success;
  if (rate >= 60) return C.turquoise;
  if (rate >= 40) return C.warning;
  return C.error;
}


const thinBorder = {
  top: { style: 'thin' as const, color: { rgb: C.grayBorder } },
  bottom: { style: 'thin' as const, color: { rgb: C.grayBorder } },
  left: { style: 'thin' as const, color: { rgb: C.grayBorder } },
  right: { style: 'thin' as const, color: { rgb: C.grayBorder } },
};


const headerBorder = {
  top: { style: 'thin' as const, color: { rgb: C.grayBorder } },
  bottom: { style: 'medium' as const, color: { rgb: C.gold } },
  left: { style: 'thin' as const, color: { rgb: C.grayBorder } },
  right: { style: 'thin' as const, color: { rgb: C.grayBorder } },
};



export function applyNumberFormats(ws: XLSX.WorkSheet, data: (string | number)[][], percentCols: number[]): void {
  for (let r = 1; r < data.length; r++) {
    for (let c = 0; c < data[r]!.length; c++) {
      const addr = XLSX.utils.encode_cell({ r, c });
      const cell = ws[addr];
      if (!cell) continue;

      const val = data[r]![c];
      if (typeof val === 'number') {
        cell.t = 'n';
        cell.v = val;
        if (percentCols.includes(c)) {
          cell.z = '0.0"%"';
        }
      }
    }
  }
}


export function autoColWidths(ws: XLSX.WorkSheet, data: (string | number)[][]): void {
  ws['!cols'] = data[0]!.map((_, i) => ({
    wch: Math.max(...data.map(row => String(row[i] ?? '').length), 10) + 2,
  }));
}



export function applyHeaderStyle(ws: XLSX.WorkSheet, colCount: number, rowIndex: number): void {
  for (let c = 0; c < colCount; c++) {
    const addr = XLSX.utils.encode_cell({ r: rowIndex, c });
    const cell = ws[addr];
    if (!cell) continue;
    cell.s = {
      font: { bold: true, color: { rgb: C.white }, sz: 10, name: 'Calibri' },
      fill: { fgColor: { rgb: C.navy } },
      alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
      border: headerBorder,
    };
  }
}



export function applyDataStyles(
  ws: XLSX.WorkSheet,
  data: (string | number)[][],
  headerRow: number,
  percentCols: number[],
  attendanceCol?: number,
  riskCols?: number[],
): void {
  for (let r = 1; r < data.length; r++) {
    const excelRow = headerRow + r;
    const isOdd = r % 2 === 1;
    const bgColor = isOdd ? C.turquoiseLight : C.white;

    for (let c = 0; c < data[r]!.length; c++) {
      const addr = XLSX.utils.encode_cell({ r: excelRow, c });
      const cell = ws[addr];
      if (!cell) continue;

      const style: any = {
        font: { sz: 9, name: 'Calibri', color: { rgb: C.navy } },
        fill: { fgColor: { rgb: bgColor } },
        border: thinBorder,
        alignment: { vertical: 'center' },
      };

      const val = data[r]![c];
      if (typeof val === 'number') {
        cell.t = 'n';
        cell.v = val;
        style.alignment.horizontal = 'center';
        if (percentCols.includes(c)) {
          cell.z = '0.0"%"';
        }
      }

      if (attendanceCol !== undefined && c === attendanceCol && typeof val === 'number') {
        style.font = { ...style.font, bold: true, color: { rgb: attendanceExcelColor(val) } };
      }

      if (riskCols?.includes(c) && typeof val === 'number' && val > 0) {
        style.font = { ...style.font, bold: true, color: { rgb: C.error } };
      }

      cell.s = style;
    }
  }
}



export function addTitleRow(ws: XLSX.WorkSheet, title: string, colSpan: number, rowIndex: number): number {
  const addr = XLSX.utils.encode_cell({ r: rowIndex, c: 0 });
  ws[addr] = {
    v: title,
    t: 's',
    s: {
      font: { bold: true, color: { rgb: C.navy }, sz: 14, name: 'Calibri' },
      alignment: { horizontal: 'left', vertical: 'center' },
    },
  };
  if (!ws['!merges']) ws['!merges'] = [];
  ws['!merges'].push({ s: { r: rowIndex, c: 0 }, e: { r: rowIndex, c: colSpan - 1 } });

  if (!ws['!rows']) ws['!rows'] = [];
  ws['!rows'][rowIndex] = { hpt: 28 };

  return rowIndex + 1;
}


export function addSubtitleRow(ws: XLSX.WorkSheet, text: string, colSpan: number, rowIndex: number): number {
  const dateStr = getNow().toLocaleDateString('tr-TR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
  const addr = XLSX.utils.encode_cell({ r: rowIndex, c: 0 });
  ws[addr] = {
    v: `${text} — ${dateStr}`,
    t: 's',
    s: {
      font: { italic: true, color: { rgb: C.grayText }, sz: 9, name: 'Calibri' },
      alignment: { horizontal: 'left', vertical: 'center' },
    },
  };
  if (!ws['!merges']) ws['!merges'] = [];
  ws['!merges'].push({ s: { r: rowIndex, c: 0 }, e: { r: rowIndex, c: colSpan - 1 } });
  return rowIndex + 1;
}


export interface SheetConfig {
  title: string;
  subtitle?: string;
  headers: string[];
  data: (string | number)[][];
  percentCols?: number[];
  attendanceCol?: number;
  riskCols?: number[];
  colWidths?: number[];
}


export function createStyledSheet(config: SheetConfig): XLSX.WorkSheet {
  const { title, subtitle, headers, data, percentCols = [], attendanceCol, riskCols, colWidths } = config;
  const colCount = headers.length;

  const ws: XLSX.WorkSheet = {};
  ws['!ref'] = undefined;

  let row = 0;
  row = addTitleRow(ws, title, colCount, row);
  if (subtitle) {
    row = addSubtitleRow(ws, subtitle, colCount, row);
  }
  row++;

  const tableData: (string | number)[][] = [headers, ...data];

  const headerRowIndex = row;
  for (let r = 0; r < tableData.length; r++) {
    for (let c = 0; c < tableData[r]!.length; c++) {
      const addr = XLSX.utils.encode_cell({ r: row + r, c });
      const val = tableData[r]![c];
      ws[addr] = {
        v: val,
        t: typeof val === 'number' ? 'n' : 's',
      };
    }
  }

  const lastRow = row + tableData.length - 1;
  const lastCol = colCount - 1;
  ws['!ref'] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: lastRow, c: lastCol } });

  applyHeaderStyle(ws, colCount, headerRowIndex);

  applyDataStyles(ws, tableData, headerRowIndex, percentCols, attendanceCol, riskCols);

  if (colWidths) {
    ws['!cols'] = colWidths.map(w => ({ wch: w }));
  } else {
    ws['!cols'] = headers.map((h, i) => ({
      wch: Math.max(
        h.length,
        ...data.map(row => String(row[i] ?? '').length),
        10,
      ) + 2,
    }));
  }

  return ws;
}


export function translateRiskLevel(level: string): string {
  switch (level) {
    case 'Exceeded': return 'Aştı';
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
    case 'Midterm': return 'Vize Sınavı';
    case 'Final': return 'Final Sınavı';
    case 'Makeup': return 'Bütünleme Sınavı';
    default: return type;
  }
}

