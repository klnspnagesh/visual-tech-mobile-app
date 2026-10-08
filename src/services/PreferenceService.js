import { middlewareApi } from './ApiClient';

export const getPreferenceAync = async () => {
  try {
    const response = await middlewareApi.get('/Maintenance/GetDivisionPreferences');
    return response.data;
  } catch (error) {
    throw error;
  }
};
