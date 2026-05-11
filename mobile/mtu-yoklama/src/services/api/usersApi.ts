import apiClient from './apiClient';

export const usersApi = {
  updateLanguage: (userId: number, languageCode: string) =>
    apiClient.put<void>(`/users/${userId}/language`, { languageCode }),
};
