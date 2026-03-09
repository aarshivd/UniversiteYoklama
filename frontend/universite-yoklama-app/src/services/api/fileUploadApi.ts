import apiClient from './apiClient';
import type { ApiResponse, FileUploadResponse } from '@/types/api.types';

// ═══════════════════════════════════════════════════════════════════════════════
// FILE UPLOAD API - /api/fileupload endpoints
// ═══════════════════════════════════════════════════════════════════════════════

export const fileUploadApi = {
  /**
   * Mazeret dosyası yükle
   * POST /api/fileupload/excuse
   * Desteklenen formatlar: jpg, jpeg, png, pdf, doc, docx
   * Maksimum boyut: 10MB
   */
  async uploadExcuseFile(file: File): Promise<FileUploadResponse> {
    const formData = new FormData();
    formData.append('file', file);

    const { data } = await apiClient.post<ApiResponse<FileUploadResponse>>(
      '/fileupload/excuse',
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        timeout: 60000, // 1 dakika timeout (dosya yükleme için)
      }
    );
    return data.data!;
  },

  /**
   * Mazeret dosyasını indir
   * GET /api/fileupload/excuse/{fileId}
   */
  async downloadExcuseFile(fileId: number): Promise<Blob> {
    const { data } = await apiClient.get<Blob>(
      `/fileupload/excuse/${fileId}`,
      {
        responseType: 'blob',
      }
    );
    return data;
  },
};

export default fileUploadApi;
