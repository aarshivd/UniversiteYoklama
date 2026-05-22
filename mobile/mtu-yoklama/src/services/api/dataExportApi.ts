import apiClient from './apiClient';

export const dataExportApi = {
  async fetchMyDataJson(): Promise<string> {
    const res = await apiClient.get('/data-export/my-data?format=json');
    const payload = res.data;
    if (typeof payload === 'string') return payload;
    return JSON.stringify(payload, null, 2);
  },
};

export default dataExportApi;
