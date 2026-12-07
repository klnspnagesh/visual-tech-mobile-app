// wostatusasync: vtapi answers an ERP refusal with HTTP 200 { success:false, message, log_id } (it used to be a 400).
// The refusal must come back as rejected with the ERP text, and must NOT be queued for retry.
jest.mock('@react-native-community/netinfo', () => ({ fetch: jest.fn(() => Promise.resolve({ isConnected: true })) }));
jest.mock('../src/sqlDatabase/LocalDbComponents/CommonTransaction', () => ({
  insertTransactionFromObject: jest.fn(() => Promise.resolve()),
  priorityValc: jest.fn(() => 1),
}));
jest.mock('../src/sqlDatabase/LocalDbComponents/DbWorkOrderoffline', () => ({ fetchDetails: jest.fn() }));
jest.mock('../src/sqlDatabase/LocalDbComponents/DbAttachments', () => ({
  attachmentIdMatchVariants: jest.fn(),
  attachmentIdPlaceholders: jest.fn(),
}));
jest.mock('../src/services/uuidOperations', () => ({ addTransactionInUUID: jest.fn() }));
jest.mock('../src/sqlDatabase/SqliteMainDb', () => ({ __esModule: true, default: {} }));
jest.mock('../src/config/Environment', () => ({ __esModule: true, default: { ninePackUrl: 'https://vtapi.test' } }));
jest.mock('../src/sqlDatabase/DownloadWoData', () => ({ __esModule: true, default: jest.fn(), WritePriority: {} }));
jest.mock('../src/screens/AppContextLogin/LoginAppContext', () => ({ UseAppContext: jest.fn() }));
jest.mock('../src/store/globalStore', () => ({
  setPrefrences: jest.fn(),
  useLoginDetailsStore: { getState: () => ({}) },
  getToken: jest.fn(),
}));
jest.mock('../src/screens/workorder/workorder/workOrderUtils/WorkOrderUtils', () => ({ safeParse: jest.fn() }));
jest.mock('../src/services/Uuid', () => ({ generateUuiduuidv4: jest.fn(() => Promise.resolve('uuid-1')) }));
jest.mock('../src/screens/login/pinStore', () => ({ getSharePin: jest.fn(), initLicenseCache: jest.fn() }));
jest.mock('../src/services/ApiClient', () => ({ ninePackApi: { put: jest.fn() }, middlewareApi: {} }));
jest.mock('../src/screens/workorder/Store/WorkOrderListStore', () => ({ useWorkOrderListStore: { getState: () => ({}) } }));
jest.mock('../src/store/WoStatusSyncStore', () => ({
  setWoStatusSync: jest.fn(),
  WO_STATUS_SYNC: { PENDING: 'pending', SYNCED: 'synced', ERROR: 'error' },
  apiErrorMessage: jest.fn((e) => e?.response?.data?.message || ''),
}));

import { wostatusasync } from '../src/services/WorkOrderService';
import { ninePackApi } from '../src/services/ApiClient';
import { insertTransactionFromObject } from '../src/sqlDatabase/LocalDbComponents/CommonTransaction';
import { setWoStatusSync } from '../src/store/WoStatusSyncStore';

describe('wostatusasync -- ERP refusal answered with HTTP 200', () => {
  beforeEach(() => jest.clearAllMocks());

  it('a 200 refusal is rejected with the ERP text and nothing is queued', async () => {
    const body = { success: false, message: 'COMPL STATUS NOT ALLOWED. WO: 434502 | Final Amount must be zero.', log_id: 10456881 };
    ninePackApi.put.mockResolvedValue({ data: body });

    const res = await wostatusasync('56446', 'COMPL');

    expect(res).toEqual({ ...body, rejected: true });
    expect(insertTransactionFromObject).not.toHaveBeenCalled();
    expect(setWoStatusSync).toHaveBeenLastCalledWith('56446', 'error', body.message);
  });

  it('an accepted change is stored as synced', async () => {
    ninePackApi.put.mockResolvedValue({ data: { success: true, data: { wrk_ord_nbr: '56446', status: 'COMPL' } } });

    const res = await wostatusasync('56446', 'COMPL');

    expect(res.success).toBe(true);
    expect(insertTransactionFromObject).toHaveBeenCalledWith(
      expect.objectContaining({ server_sync: true, server_id: '56446' }), null, true,
    );
  });

  it('a network/server error is still queued for retry', async () => {
    ninePackApi.put.mockRejectedValue(new Error('Network Error'));

    await expect(wostatusasync('56446', 'COMPL')).rejects.toThrow('Failed to update work order status online');
    expect(insertTransactionFromObject).toHaveBeenCalledWith(expect.objectContaining({ server_sync: false }), null, true);
  });
});
