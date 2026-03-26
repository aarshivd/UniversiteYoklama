// ═══════════════════════════════════════════════════════════════
// PDF ADMIN — Bölüm yöneticisi (Admin) düzeyinde PDF exportları
// Ders, öğrenci, risk, oturum ve genel rapor
// ═══════════════════════════════════════════════════════════════

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  MTU, attendanceColor, registerFont, safeRate, loadLogo, setTextStyle,
  addPremiumHeader, addSectionDivider, addPremiumCards, addPremiumFooter,
  premiumTableDefaults,
  drawHorizontalBarChart, drawCountBarChart,
} from './pdfCore';

// ═══════════════════════════════════════════════════════════════
// ADMIN DERS RAPORU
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
    { label: 'Ort. Katılım', value: `%${safeRate(avgRate)}`, accent: attendanceColor(avgRate) },
    { label: 'Riskli Öğrenci', value: totalRisk, accent: totalRisk > 0 ? MTU.orange : MTU.success },
  ]);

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
    `%${safeRate(c.attendanceRate)}`,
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
// ADMIN ÖĞRENCİ RAPORU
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

  // Derive display status from attendance data
  const getDisplayStatus = (s: { status: string; isAtRisk: boolean; attendancePercentage: number }): string => {
    if (s.status === 'Kaldı') return 'Kaldı';
    if (s.status === 'Riskli' || s.isAtRisk) return 'Riskli';
    if (s.attendancePercentage < 30) return 'Kritik';
    if (s.attendancePercentage < 50) return 'Riskli';
    return 'Başarılı';
  };

  const allStudentIds = new Set<string>();
  let totalRisk = 0;
  let totalFailed = 0;
  let totalAttendance = 0;
  let totalCount = 0;
  data.courseStudentData.forEach(cd => {
    cd.students.forEach(s => {
      allStudentIds.add(s.studentNumber);
      const displayStatus = getDisplayStatus(s);
      if (displayStatus === 'Kaldı') totalFailed++;
      else if (displayStatus !== 'Başarılı') totalRisk++;
      totalAttendance += s.attendancePercentage;
      totalCount++;
    });
  });
  const avgAtt = totalCount > 0 ? totalAttendance / totalCount : 0;
  const successCount = totalCount - totalRisk - totalFailed;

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
    { label: 'Kalan Kayıt', value: totalFailed, accent: MTU.error },
    { label: 'Ort. Katılım', value: `%${avgAtt.toFixed(1)}`, accent: attendanceColor(avgAtt) },
  ]);

  let currentY = cardsY + 4;

  for (const courseData of data.courseStudentData) {
    if (courseData.students.length === 0) continue;

    if (currentY > doc.internal.pageSize.height - 40) {
      doc.addPage();
      currentY = 20;
    }

    currentY = addSectionDivider(doc, `${courseData.courseCode} — ${courseData.courseName}`, currentY);

    const failedCount = courseData.students.filter(s => getDisplayStatus(s) === 'Kaldı').length;
    const riskyCount = courseData.students.filter(s => { const st = getDisplayStatus(s); return st === 'Riskli' || st === 'Kritik'; }).length;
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
      `%${safeRate(s.theoreticalAttendancePercentage)}`,
      `%${safeRate(s.practicalAttendancePercentage)}`,
      `%${safeRate(s.attendancePercentage)}`,
      getDisplayStatus(s),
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
        if ([5, 6, 7].includes(cellData.column.index) && cellData.section === 'body') {
          const num = parseFloat(String(cellData.cell.raw).replace('%', ''));
          if (!isNaN(num)) {
            cellData.cell.styles.textColor = attendanceColor(num);
            cellData.cell.styles.fontStyle = 'bold';
          }
        }
        if (cellData.column.index === 8 && cellData.section === 'body') {
          const text = String(cellData.cell.raw);
          if (text === 'Başarılı') cellData.cell.styles.textColor = MTU.success;
          else if (text === 'Riskli' || text === 'Risk') {
            cellData.cell.styles.textColor = MTU.orange;
            cellData.cell.styles.fontStyle = 'bold';
          } else if (text === 'Kritik' || text === 'Kaldı') {
            cellData.cell.styles.textColor = MTU.error;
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
// ADMIN RİSK RAPORU
// ═══════════════════════════════════════════════════════════════

export interface AdminRiskPDFData {
  departmentName: string;
  riskBreakdown?: { total: number; critical: number; high: number; medium: number; low: number };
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

  // Compute risk categories directly from student data
  const riskyCount = data.students.filter(s => s.remainingAbsences > 0 && s.remainingAbsences <= 2).length;
  const failedCount = data.students.filter(s => s.remainingAbsences <= 0).length;
  const totalRiskCount = data.students.length;

  const cardsY = addPremiumCards(doc, startY + 2, [
    { label: 'Riskli Öğrenci', value: riskyCount, accent: MTU.orange },
    { label: 'Devamsızlıktan Kalan', value: failedCount, accent: MTU.error },
    { label: 'Toplam', value: totalRiskCount, accent: MTU.navy },
  ]);

  let riskChartEndY = cardsY + 4;
  if (totalRiskCount > 0) {
    riskChartEndY = drawCountBarChart(doc, riskChartEndY, [
      { label: 'Riskli (1-2 Hak)', value: riskyCount, color: MTU.orange },
      { label: 'Kalan (Hak Bitti)', value: failedCount, color: MTU.error },
    ], 'Risk Dağılımı');
  }

  const riskLevelTr = (level: string) => {
    if (level === 'Exceeded') return 'Aştı';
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
      if (text === 'Aştı' || text === 'Kritik') { cellData.cell.styles.textColor = MTU.error; cellData.cell.styles.fontStyle = 'bold'; }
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
    `%${safeRate(s.attendanceRate)}`, riskLevelTr(s.riskLevel),
  ];

  let currentY = riskChartEndY;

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

  if (riskyStudents.length === 0 && failedStudents.length === 0) {
    currentY = addSectionDivider(doc, 'Risk Durumu', currentY);
    setTextStyle(doc, 10, MTU.success);
    doc.text('Riskli veya devamsızlıktan kalan öğrenci bulunmamaktadır.', 14, currentY + 6);
    currentY += 16;
  }

  if (data.coursesOverview && data.coursesOverview.length > 0) {
    if (currentY > doc.internal.pageSize.height - 40) { doc.addPage(); currentY = 14; }
    currentY = addSectionDivider(doc, 'Ders Bazında Risk Özeti', currentY);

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
        `%${safeRate(c.attendanceRate)}`,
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
        if (cellData.column.index === 4 && cellData.section === 'body') {
          const val = parseInt(String(cellData.cell.raw), 10);
          if (val > 0) { cellData.cell.styles.textColor = MTU.orange; cellData.cell.styles.fontStyle = 'bold'; }
        }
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
// ADMIN OTURUM RAPORU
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
        if (cellData.column.index === 7 && cellData.section === 'body') {
          const num = parseFloat(String(cellData.cell.raw).replace('%', ''));
          if (!isNaN(num)) {
            cellData.cell.styles.textColor = attendanceColor(num);
            cellData.cell.styles.fontStyle = 'bold';
          }
        }
        if (cellData.column.index === 3 && cellData.section === 'body') {
          const text = String(cellData.cell.raw);
          if (text === 'Teorik') cellData.cell.styles.textColor = MTU.turquoise;
          else if (text === 'Uygulama') cellData.cell.styles.textColor = MTU.gold;
        }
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
// ADMIN SINAV RAPORU
// ═══════════════════════════════════════════════════════════════

export interface AdminExamPDFData {
  departmentName: string;
  exams: Array<{
    examSessionId: number;
    courseName: string;
    courseCode: string;
    examType: string;
    examTypeName: string;
    examDate: string;
    timeRange: string;
    classroomName: string;
    teacherName?: string;
    enrolledCount: number;
    attendedCount: number;
    attendanceRate: number;
    isFinalized: boolean;
    students: Array<{
      studentNumber: string;
      studentName: string;
      isPresent: boolean;
      attendanceTime?: string;
      status: string;
      isLocationValid: boolean;
      distanceFromClassroom?: number;
      isExcused: boolean;
      excuseReason?: string;
      excuseStatus?: string;
    }>;
  }>;
}

export async function exportAdminExamsPDF(data: AdminExamPDFData): Promise<void> {
  const doc = new jsPDF('l', 'mm', 'a4');
  registerFont(doc);
  const logo = await loadLogo();

  // Sonuçlanmamış sınavları rapordan tamamen çıkar
  const finalizedExams = data.exams.filter(e => e.isFinalized);

  const totalExams = finalizedExams.length;
  const totalEnrolled = finalizedExams.reduce((s, e) => s + e.enrolledCount, 0);
  const totalAttended = finalizedExams.reduce((s, e) => s + e.attendedCount, 0);
  const avgRate = totalExams > 0
    ? finalizedExams.reduce((s, e) => s + e.attendanceRate, 0) / totalExams : 0;

  const startY = addPremiumHeader(doc, {
    title: 'Sınav Yoklama Raporu',
    subtitle: data.departmentName,
    generatedBy: 'Bölüm Yöneticisi',
    logo,
  });

  const cardsY = addPremiumCards(doc, startY + 2, [
    { label: 'Toplam Sınav', value: totalExams, accent: MTU.error },
    { label: 'Toplam Kayıtlı', value: totalEnrolled, accent: MTU.navy },
    { label: 'Toplam Katılan', value: totalAttended, accent: MTU.turquoise },
    { label: 'Ort. Katılım', value: `%${safeRate(avgRate)}`, accent: attendanceColor(avgRate) },
  ]);

  // Summary bar chart
  let currentY = cardsY + 4;
  if (finalizedExams.length > 0) {
    const chartItems = finalizedExams.map(e => ({
      label: `${e.courseCode} — ${e.examTypeName}`,
      value: e.attendanceRate,
      color: attendanceColor(e.attendanceRate),
    }));
    currentY = drawHorizontalBarChart(doc, currentY, chartItems, 'Sınav Bazında Katılım');
  }

  // Summary table
  currentY = addSectionDivider(doc, 'Sınav Listesi', currentY);

  // Ders bazlı sırala (courseCode asc, examType: Midterm → Final → Makeup)
  const examTypeOrder: Record<string, number> = { Midterm: 0, Final: 1, Makeup: 2 };
  const sortedExams = [...finalizedExams].sort((a, b) => {
    const codeComp = a.courseCode.localeCompare(b.courseCode);
    if (codeComp !== 0) return codeComp;
    return (examTypeOrder[a.examType] ?? 9) - (examTypeOrder[b.examType] ?? 9);
  });

  const summaryData = sortedExams.map((e, i) => [
    (i + 1).toString(),
    e.courseCode,
    e.courseName,
    e.examTypeName,
    e.examDate,
    e.timeRange,
    e.classroomName,
    e.teacherName || '-',
    e.isFinalized ? `${e.attendedCount}/${e.enrolledCount}` : '-',
    e.isFinalized ? `%${safeRate(e.attendanceRate)}` : 'Bekliyor',
  ]);

  autoTable(doc, {
    startY: currentY,
    head: [['#', 'Kod', 'Ders Adı', 'Tür', 'Tarih', 'Saat', 'Sınıf', 'Öğretmen', 'Katılım', 'Oran']],
    body: summaryData,
    ...premiumTableDefaults(),
    styles: { ...premiumTableDefaults().styles, fontSize: 7.5 },
    headStyles: { ...premiumTableDefaults().headStyles, fillColor: MTU.error },
    columnStyles: {
      0: { cellWidth: 8, halign: 'center' },
      1: { cellWidth: 18 },
      2: { cellWidth: 'auto' },
      3: { cellWidth: 22, halign: 'center' },
      4: { cellWidth: 22 },
      5: { cellWidth: 24 },
      6: { cellWidth: 22 },
      7: { cellWidth: 30 },
      8: { cellWidth: 18, halign: 'center' },
      9: { cellWidth: 16, halign: 'center' },
    },
    didDrawCell: (cellData: any) => {
      if (cellData.column.index === 9 && cellData.section === 'body') {
        const num = parseFloat(String(cellData.cell.raw).replace('%', ''));
        if (!isNaN(num)) {
          cellData.cell.styles.textColor = attendanceColor(num);
          cellData.cell.styles.fontStyle = 'bold';
        }
      }
      if (cellData.column.index === 3 && cellData.section === 'body') {
        cellData.cell.styles.textColor = MTU.error;
      }
    },
  });

  currentY = (doc as any).lastAutoTable?.finalY + 8 || currentY + 40;

  // Per-exam student tables (ders bazlı sıralı)
  for (const exam of sortedExams) {
    if (!exam.students || exam.students.length === 0) continue;

    if (currentY > doc.internal.pageSize.height - 40) {
      doc.addPage();
      currentY = 14;
    }

    currentY = addSectionDivider(doc, `${exam.courseCode} — ${exam.courseName} (${exam.examTypeName})`, currentY);

    // Mini info
    setTextStyle(doc, 8, MTU.gray);
    doc.text(`Tarih: ${exam.examDate}  |  Saat: ${exam.timeRange}  |  Sınıf: ${exam.classroomName}  |  Katılım: ${exam.attendedCount}/${exam.enrolledCount} (%${safeRate(exam.attendanceRate)})`, 14, currentY);
    currentY += 6;

    const getStudentStatus = (s: typeof exam.students[0]): string => {
      if (!exam.isFinalized) return '—';
      if (s.isPresent && s.isLocationValid) return 'Katıldı';
      if (s.isPresent && !s.isLocationValid) return 'Sınıf Dışı';
      if (s.isExcused) return 'Mazeretli';
      return 'Katılmadı';
    };

    const stuData = exam.students.map((s, i) => [
      (i + 1).toString(),
      s.studentNumber,
      s.studentName,
      getStudentStatus(s),
      exam.isFinalized && s.attendanceTime ? s.attendanceTime.slice(0, 5) : '-',
      exam.isFinalized && s.isPresent ? (s.isLocationValid ? 'Geçerli' : 'Geçersiz') : '-',
      exam.isFinalized && s.distanceFromClassroom != null ? `${Math.round(s.distanceFromClassroom)}m` : '-',
      exam.isFinalized && s.isExcused ? (s.excuseStatus === 'Approved' ? 'Onaylı' : 'Bekliyor') : '-',
    ]);

    autoTable(doc, {
      startY: currentY,
      head: [['#', 'Öğrenci No', 'Ad Soyad', 'Durum', 'Saat', 'Konum', 'Mesafe', 'Mazeret']],
      body: stuData,
      ...premiumTableDefaults(),
      headStyles: { ...premiumTableDefaults().headStyles, fillColor: MTU.error },
      columnStyles: {
        0: { cellWidth: 10, halign: 'center' },
        1: { cellWidth: 28 },
        2: { cellWidth: 'auto' },
        3: { cellWidth: 25, halign: 'center' },
        4: { cellWidth: 18, halign: 'center' },
        5: { cellWidth: 20, halign: 'center' },
        6: { cellWidth: 20, halign: 'center' },
        7: { cellWidth: 22, halign: 'center' },
      },
      didDrawCell: (cellData: any) => {
        if (cellData.column.index === 3 && cellData.section === 'body') {
          const text = String(cellData.cell.raw);
          if (text === 'Katıldı') cellData.cell.styles.textColor = MTU.success;
          else if (text === 'Sınıf Dışı') cellData.cell.styles.textColor = MTU.orange;
          else if (text === 'Mazeretli') cellData.cell.styles.textColor = MTU.turquoise;
          else if (text === 'Katılmadı') cellData.cell.styles.textColor = MTU.error;
        }
      },
    });

    currentY = (doc as any).lastAutoTable?.finalY + 8 || currentY + 40;
  }

  addPremiumFooter(doc);
  const dateStr = new Date().toLocaleDateString('tr-TR').replace(/\./g, '-');
  doc.save(`Sinav_Yoklama_Raporu_${dateStr}.pdf`);
}

// ═══════════════════════════════════════════════════════════════
// ADMIN GENEL RAPOR (Master - Çok Sayfalı)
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
  riskBreakdown?: { total: number; critical: number; high: number; medium: number; low: number };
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

  // ── SAYFA 1: Bölüm Genel Özeti ──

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
    { label: 'Katılım Oranı', value: `%${safeRate(s.attendanceRate)}`, accent: attendanceColor(s.attendanceRate) },
    { label: 'Riskli Öğrenci', value: s.studentsAtRisk, accent: s.studentsAtRisk > 0 ? MTU.orange : MTU.success },
  ]);

  let y = cardsY + 4;
  if (data.courses.length > 0) {
    const chartItems = data.courses.map(c => ({
      label: `${c.courseCode} — ${c.courseName}`,
      value: c.attendanceRate,
      color: attendanceColor(c.attendanceRate),
    }));
    y = drawHorizontalBarChart(doc, y, chartItems, 'Ders Bazında Katılım Karşılaştırması');
  }

  // Risk dağılımı — studentsAtRisk'ten hesapla
  if (data.studentsAtRisk.length > 0) {
    const genRisky = data.studentsAtRisk.filter(s => s.remainingAbsences > 0 && s.remainingAbsences <= 2).length;
    const genFailed = data.studentsAtRisk.filter(s => s.remainingAbsences <= 0).length;
    y = drawCountBarChart(doc, y, [
      { label: 'Riskli (1-2 Hak)', value: genRisky, color: MTU.orange },
      { label: 'Kalan (Hak Bitti)', value: genFailed, color: MTU.error },
    ], 'Risk Dağılımı');
  }

  // ── SAYFA 2: Ders Performans Detayı ──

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
    `%${safeRate(c.attendanceRate)}`,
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

  // ── SAYFA 3+: Öğrenci Katılım Detayı ──

  y = (doc as any).lastAutoTable?.finalY + 8 || 20;

  for (const courseData of data.courseStudentData) {
    if (courseData.students.length === 0) continue;

    if (y > doc.internal.pageSize.height - 40) {
      doc.addPage();
      y = 14;
    }

    y = addSectionDivider(doc, `${courseData.courseCode} — ${courseData.courseName}`, y);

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
      `%${safeRate(st.theoreticalAttendancePercentage)}`,
      `%${safeRate(st.practicalAttendancePercentage)}`,
      `%${safeRate(st.attendancePercentage)}`,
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

  // ── SAYFA N: Risk Analizi ──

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
      st.remainingAbsences.toString(), `%${safeRate(st.attendanceRate)}`,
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
      st.remainingAbsences.toString(), `%${safeRate(st.attendanceRate)}`,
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

  // ── SAYFA SON: Oturum Özeti ──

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
