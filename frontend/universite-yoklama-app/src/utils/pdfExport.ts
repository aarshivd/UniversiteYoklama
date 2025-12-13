// ========================================
// GÜNCELLENMIŞ pdfExport.ts
// Frontend/src/utils/pdfExport.ts
// ========================================

// Frontend/src/utils/pdfExport.ts
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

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