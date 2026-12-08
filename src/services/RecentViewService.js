import { middlewareApi, ninePackApi } from './ApiClient';
import InternetConnectionCheck from '../components/molecules/InternetConnectionCheck';
import { generateUuiduuidv4 } from './Uuid';
import { getWorkOrderMemoryBoardNote } from '../sqlDatabase/LocalDbComponents/MemoryBoardRepository';
import { APIMETHODS, notesTagsTypes, ViewType } from '../utils/constants';

// File Room's "Recently Viewed Work Orders" - same paged POST the web's File Room
// sends. Payload: { TechnicianCode, TechDate, SponsorId, Page, PageSize }, or with the
// calendar's dates { SponsorId, Dates: ['YYYY-MM-DD', ...], Page, PageSize };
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

// The details screen remounts when a preview finishes downloading; one open is one view.
const REPEAT_VIEW_WINDOW_MS = 10000;
let lastRecordedView = { workOrderId: null, at: 0 };

// Records that this work order was opened, so it shows in File Room's Recently Viewed list -
// the same view_type 20 row the web posts when a work order card is clicked, carrying the
// work order's memory board note. Online only and best effort: an offline open is not recorded.
// Not routed through addMemoryBoardNoteAsync: that also writes the row into the local
// recent_view table, which drives the memory board pin (view_type 10).
export const recordWorkOrderView = async workOrderId => {
  const woId = Math.trunc(Number(workOrderId));
  // Offline-created work orders carry a uuid until they sync; the server has no id for them yet.
  if (!Number.isFinite(woId) || woId <= 0) return;
  const now = Date.now();
  if (lastRecordedView.workOrderId === woId && now - lastRecordedView.at < REPEAT_VIEW_WINDOW_MS) return;
  lastRecordedView = { workOrderId: woId, at: now };
  try {
    if (!(await InternetConnectionCheck())) return;
    const note = await getWorkOrderMemoryBoardNote(ViewType.MEMORY_BOARD, woId).catch(() => '');
    await ninePackApi.post('/customer/recent/view', {
      view_type: ViewType.WORK_ORDER,
      recent_view_id: 0,
      reference_type: notesTagsTypes.work_order,
      reference_id: woId,
      resolve: 1,
      note,
      work_order_id: woId,
      device_local_db_id: 2,
      action: APIMETHODS.POST,
      uuid: await generateUuiduuidv4(),
    });
  } catch (error) {
    console.warn('[RecentViewService] recordWorkOrderView failed', error?.message);
  }
};
