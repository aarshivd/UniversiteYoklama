import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { getAccessToken } from '@services/api/apiClient';
import type { SessionReport } from '@/types/teacher.types';

export async function shareSessionCsv(report: SessionReport, filename: string): Promise<void> {
  const rows = report.studentsAttendance ?? [];
  const lines: string[] = [
    'Öğrenci No,Ad Soyad,Durum,Giriş Saati,Konum Geçerli,Mesafe (m)',
    ...rows.map((r) => [
      r.studentNumber,
      `"${r.studentName.replace(/"/g, '""')}"`,
      r.attendanceStatus,
      r.checkinTime
        ? new Date(r.checkinTime).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
        : '',
      r.isValidLocation != null ? (r.isValidLocation ? 'Evet' : 'Hayır') : '',
      r.distanceFromClassroom != null ? Math.round(r.distanceFromClassroom) : '',
    ].join(',')),
  ];
  const csv = lines.join('\n');
  const file = new File(Paths.document, filename);
  if (file.exists) file.delete();
  file.write(csv);
  const available = await Sharing.isAvailableAsync();
  if (!available) throw new Error('Sharing not available');
  await Sharing.shareAsync(file.uri, { mimeType: 'text/csv', dialogTitle: filename });
}

export async function shareReportPdf(apiEndpoint: string, filename: string): Promise<void> {
  const token = getAccessToken();
  const destFile = new File(Paths.document, filename);
  if (destFile.exists) destFile.delete();

  const downloaded = await File.downloadFileAsync(apiEndpoint, destFile, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  const available = await Sharing.isAvailableAsync();
  if (!available) throw new Error('Sharing not available');
  await Sharing.shareAsync(downloaded.uri, {
    mimeType: 'application/pdf',
    dialogTitle: filename,
  });
}
