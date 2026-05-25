import { getNow } from '@/utils/timeUtils';
import * as XLSX from 'xlsx-js-style';
import type { FacultyCompleteReport, StudentAtRiskDetail } from '@/types/report.types';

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

function attendanceFontStyle(rate: number): XLSX.CellStyle {
  let rgb = 'EF4444';
  if (rate >= 80) rgb = '16B981';
  else if (rate >= 60) rgb = '12A7CD';
  else if (rate >= 40) rgb = 'F59E0B';
  return {
    font: { bold: true, sz: 10, name: 'Calibri', color: { rgb } },
    alignment: { horizontal: 'center', vertical: 'center' },
    border: BORDER_ALL,
  };
}

function riskFontStyle(level: string): XLSX.CellStyle {
  const colors: Record<string, string> = { 'Kritik': 'DC2626', 'Yüksek': 'EF7F1A', 'Orta': 'F59E0B', 'Düşük': '22C55E' };
  return {
    font: { bold: true, sz: 10, name: 'Calibri', color: { rgb: colors[level] ?? '000000' } },
    alignment: { horizontal: 'center', vertical: 'center' },
    border: BORDER_ALL,
  };
}

function setCell(ws: XLSX.WorkSheet, r: number, c: number, value: string | number, style: XLSX.CellStyle): void {
  const addr = XLSX.utils.encode_cell({ r, c });
  const t = typeof value === 'number' ? 'n' : 's';
  ws[addr] = { v: value, t, s: style };
}

function setMergedRow(ws: XLSX.WorkSheet, row: number, colCount: number, value: string, style: XLSX.CellStyle): void {
  setCell(ws, row, 0, value, style);
  for (let c = 1; c < colCount; c++) setCell(ws, row, c, '', style);
  if (!ws['!merges']) ws['!merges'] = [];
  ws['!merges'].push({ s: { r: row, c: 0 }, e: { r: row, c: colCount - 1 } });
}

function setHeaderRow(ws: XLSX.WorkSheet, row: number, headers: string[], style: XLSX.CellStyle = headerStyle): void {
  headers.forEach((h, c) => setCell(ws, row, c, h, style));
}

function setDataRow(
  ws: XLSX.WorkSheet,
  row: number,
  values: (string | number)[],
  opts?: { percentCols?: number[]; centerCols?: number[]; rightCols?: number[]; riskCol?: number },
): void {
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
}

function updateRange(ws: XLSX.WorkSheet, rowCount: number, colCount: number): void {
  ws['!ref'] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: rowCount - 1, c: colCount - 1 } });
}

export function buildFacultyReportWorkbook(
  completeReport: FacultyCompleteReport,
  studentsAtRisk: StudentAtRiskDetail[],
  facultyName: string,
): XLSX.WorkBook {
  const wb = XLSX.utils.book_new();
  const dateFull = getNow().toLocaleDateString('tr-TR');

  {
    const ws = XLSX.utils.aoa_to_sheet([[]]);
    const cols = 9;
    let row = 0;

    setMergedRow(ws, row++, cols, 'MALATYA TURGUT ÖZAL ÜNİVERSİTESİ - Fakülte Tam Kapsamlı Yoklama Raporu', titleStyle);
    setMergedRow(ws, row++, cols, `${facultyName} | Rapor Tarihi: ${dateFull}`, subTitleStyle);
    row++;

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
      for (let c = 2; c < cols; c++) setCell(ws, row, c, '', dataStyle);
      row++;
    });

    row++;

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

  {
    const ws = XLSX.utils.aoa_to_sheet([[]]);
    const cols = 10;
    let row = 0;

    setMergedRow(ws, row++, cols, 'BÖLÜM DETAYLARI', titleStyle);
    row++;

    for (const dept of completeReport.departments) {
      setMergedRow(ws, row++, cols, `${dept.departmentName} (${dept.departmentCode})`, sectionHeaderStyle);
      const miniStats = `Ders: ${dept.courseCount}  |  Öğrenci: ${dept.studentCount}  |  Öğretmen: ${dept.teacherCount}  |  Oturum: ${dept.totalSessions}  |  Katılım: %${dept.attendanceRate.toFixed(1)}  |  Riskli: ${dept.studentsAtRisk}`;
      setMergedRow(ws, row++, cols, miniStats, miniStatStyle);
      setHeaderRow(ws, row++, ['#', 'Ders Kodu', 'Ders Adı', 'Tür', 'Öğretmen', 'Öğrenci', 'Oturum', 'Son Oturum', 'Katılım (%)', 'Riskli']);

      dept.courses.forEach((c, i) => {
        setDataRow(ws, row++, [
          i + 1, c.courseCode, c.courseName,
          c.courseType === 'Theoretical' ? 'Teorik' : c.courseType === 'Practical' ? 'Uygulamalı' : c.courseType,
          c.teacherName, c.studentCount, c.totalSessions,
          c.lastSessionDate ? new Date(c.lastSessionDate).toLocaleDateString('tr-TR') : '-',
          parseFloat(c.attendanceRate.toFixed(1)), c.studentsAtRisk,
        ], { percentCols: [8], centerCols: [0, 1, 3, 5, 6, 7, 9] });
      });

      row++;
    }

    ws['!cols'] = [
      { wch: 5 }, { wch: 16 }, { wch: 35 }, { wch: 14 }, { wch: 28 },
      { wch: 12 }, { wch: 10 }, { wch: 16 }, { wch: 14 }, { wch: 10 },
    ];
    ws['!rows'] = [{ hpt: 32 }];
    updateRange(ws, row, cols);
    XLSX.utils.book_append_sheet(wb, ws, 'Bölüm Detay');
  }

  {
    const ws = XLSX.utils.aoa_to_sheet([[]]);
    const cols = 8;
    let row = 0;

    setMergedRow(ws, row++, cols, 'DERS-OTURUM DETAYLARI', titleStyle);
    row++;

    for (const dept of completeReport.departments) {
      for (const course of dept.courses) {
        if (course.sessions.length === 0) continue;
        setMergedRow(ws, row++, cols, `${course.courseCode} - ${course.courseName} (${dept.departmentName})`, courseHeaderStyle);
        const courseStats = `Öğretmen: ${course.teacherName}  |  Öğrenci: ${course.studentCount}  |  Toplam Oturum: ${course.totalSessions}  |  Katılım: %${course.attendanceRate.toFixed(1)}`;
        setMergedRow(ws, row++, cols, courseStats, miniStatStyle);
        setHeaderRow(ws, row++, ['#', 'Tarih', 'Saat', 'Tür', 'Sınıf', 'Kayıtlı', 'Katılan', 'Katılım (%)'], {
          ...headerStyle,
          fill: { fgColor: { rgb: '12A7CD' } },
        });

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

        row++;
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

  return wb;
}
