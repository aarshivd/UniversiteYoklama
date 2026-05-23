import apiClient from './apiClient';
import type { ApiResponse } from '@/types/api.types';

export interface UploadedFile {
  id: number;
  originalFileName: string;
  fileSize: number;
  contentType: string;
  uploadedAt: string;
}

export interface FileToUpload {
  uri: string;
  name: string;
  type: string;
}

export const fileUploadApi = {
  async uploadExcuseFile(file: FileToUpload): Promise<UploadedFile> {
    const formData = new FormData();
    formData.append('file', { uri: file.uri, name: file.name, type: file.type } as unknown as Blob);
    const { data } = await apiClient.post<ApiResponse<UploadedFile>>('/file-upload/excuse', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data.data!;
  },

  getProfilePhotoUrl(userId: number | undefined | null, version?: number | string | null): string | undefined {
    if (!userId) return undefined;
    const base = apiClient.defaults.baseURL ?? '';
    const v = version != null && version !== '' ? `?v=${encodeURIComponent(String(version))}` : '';
    return `${base}/fileupload/profile-photo/${userId}${v}`;
  },
};

export default fileUploadApi;
