import { middlewareApi } from './ApiClient';

// File Room's "Recently Viewed Work Orders" - same paged POST the web's File Room
// sends. Payload: { TechnicianCode, TechDate, SponsorId, Page, PageSize };
// reply: { success, data: [...], total_count }. The server records the views.
export const getRecentViewWorkOrders = async payload => {
  try {
    const response = await middlewareApi.post('/VTSWorkOrders/Recentview_Workorders/fetch', payload);
    return response.data;
  } catch (error) {
    if (error?.response) {
      throw new Error(
        `Failed to fetch recently viewed work orders (${error.response.status}): ${JSON.stringify(error.response.data ?? '')}`,
      );
    }
    throw error;
  }
};
