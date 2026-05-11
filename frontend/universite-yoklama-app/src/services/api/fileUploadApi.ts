import apiClient from './apiClient';
import type { ApiResponse, FileUploadResponse } from '@/types/api.types';


export const fileUploadApi = {
  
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
        timeout: 60000,
      }
    );
    return data.data!;
  },

  
  async downloadExcuseFile(fileId: number): Promise<Blob> {
    const { data } = await apiClient.get<Blob>(
      `/fileupload/excuse/${fileId}`,
      {
        responseType: 'blob',
      }
    );
    return data;
  },

  
  async uploadDeviceChangeFile(file: File): Promise<FileUploadResponse> {
    const formData = new FormData();
    formData.append('file', file);

    const { data } = await apiClient.post<ApiResponse<FileUploadResponse>>(
      '/fileupload/device-change',
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        timeout: 60000,
      }
    );
    return data.data!;
  },

  
  async downloadDeviceChangeFile(fileId: number): Promise<Blob> {
    const { data } = await apiClient.get<Blob>(
      `/fileupload/device-change/${fileId}`,
      {
        responseType: 'blob',
      }
    );
    return data;
  },
};

export default fileUploadApi;

