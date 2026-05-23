import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { getAccessToken } from '@services/api/apiClient';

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
