import { middlewareApi } from './ApiClient';

export const getRecentLogs = async () => {
  try {

      const response = await middlewareApi.get('/Maintenance/Logs/Recent');
      return response.data;

  } catch (error) {
    if (error?.response) {
      throw new Error(
        `Failed to fetch recent logs (${error.response.status}): ${JSON.stringify(error.response.data ?? '')}`,
      );
    }
    throw error;
  }
};
