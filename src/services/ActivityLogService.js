import { ninePackApi } from './ApiClient';


export const getActivityLog = async params => {
  try {
    const response = await ninePackApi.get('/activity-log', { params });
    return response?.data?.data;
  } catch (err) {
    throw new Error(err?.response?.data?.reason || 'Could not load the logs.');
  }
};


export const getActivityLogFilters = async () => {
  try {
    const response = await ninePackApi.get('/activity-log/filters');
    return response?.data?.data;
  } catch (err) {
    throw new Error(err?.response?.data?.reason || 'Could not load the log filters.');
  }
};
