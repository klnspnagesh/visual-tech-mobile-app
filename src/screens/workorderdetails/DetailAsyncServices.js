import NetInfo from '@react-native-community/netinfo';
import Environment from '../../config/Environment';
import Strings from '../../utils/Strings';
import { APIMETHODS } from '../../utils/constants';
import { getToken, useLoginDetailsStore } from '../../store/globalStore';
import { SocketChangesFunction } from '../../components/SocketChanges';

export const canSyncFromErp = async () => {
  // if (!useLoginDetailsStore.getState()?.erp_search) return false;
  const state = await NetInfo.fetch();
  return !!state.isConnected && !!state.isInternetReachable;
};


const ERP_SYNC_TABLES = ['work_order', 'assignment'];

// Feeds the work_order and assignment rows of the response through the socket
// pipeline, as if they had arrived over the socket: SQLite write, then
// WoResetHost.setSocketUpdate.
const applyErpSyncResponse = async (res, saveFlagForSocketRender) => {
  if (!res?.success || !Array.isArray(res?.data)) return;
  const contactRecords = res.data
    .filter(item => item?.tableName === 'contact' && item?.data)
    .map(item => ({tableName: 'contact', objects: [item.data], operation: item.action}));
  if (contactRecords.length > 0) {
    await SocketChangesFunction(contactRecords);
  }
  for (const entry of res.data.filter(item => ERP_SYNC_TABLES.includes(item?.tableName))) {
    await SocketChangesFunction(
      [{tableName: entry.tableName, objects: [entry.data], operation: entry.action, work_order_id: entry.data?.work_order_id}],
      saveFlagForSocketRender,
    );
  }
};

export const fetchUpdatedDataFromErp = async (interfaceNumber, saveFlagForSocketRender) => {
  const sponsorId = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  if (!interfaceNumber || !sponsorId) return null;

  try {
    const response = await fetch(
      Environment.middleWareUrl +
        `/WorkOrder/SyncFromErp?interfaceNumber=${encodeURIComponent(interfaceNumber)}&sponsorId=${encodeURIComponent(sponsorId)}`,
      {
        method: APIMETHODS.POST,
        headers: {
          Accept: '*/*',
          Authorization: `Bearer ${getToken()}`,
        },
      },
    );
    if (!response.ok) {
      console.log('fetchUpdatedDataFromErp - status:', response.status);
      return false;
    }
    if (saveFlagForSocketRender) {
      await applyErpSyncResponse(await response.json(), saveFlagForSocketRender);
    }
    return true;
  } catch (error) {
    console.log('fetchUpdatedDataFromErp - error:', error);
    return false;
  }
};
