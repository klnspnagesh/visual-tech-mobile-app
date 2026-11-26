import { ninePackApi } from './ApiClient';

// All Logs (Settings drawer): the sponsor's activity history, through VTAPI's
// /activity-log routes - the same ones web's Settings > Logs reads. VTAPI takes
// the sponsor from the login token and checks settings.logs.activityLog itself.

// params: { from, to, user_id, event_key, search, page, page_size }
// Resolves to { items, total, page, page_size }; throws with VTAPI's reason.
export const getActivityLog = async params => {
  try {
    const response = await ninePackApi.get('/activity-log', { params });
    return response?.data?.data;
  } catch (err) {
    throw new Error(err?.response?.data?.reason || 'Could not load the logs.');
  }
};

// Resolves to { actors: [{ user_id, name }], event_types: [{ event_key, action }] }.
export const getActivityLogFilters = async () => {
  try {
    const response = await ninePackApi.get('/activity-log/filters');
    return response?.data?.data;
  } catch (err) {
    throw new Error(err?.response?.data?.reason || 'Could not load the log filters.');
  }
};
