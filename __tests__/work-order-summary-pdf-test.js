import RNFS from 'react-native-fs';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import {
  MASTER_FORM_FLAGS,
  generateEstimateSummaryPdf,
  generateWorkOrderSummaryPdf,
  loadDivisionMasterForm,
} from '../src/screens/workorderdetails/WorkorderContainer/DetailSection/WorkOrderSummaryPdf';
import { getDivisionMasterForm, getMasterFormFieldValues } from '../src/services/AuthService';
import { getAll, getOne } from '../src/screens/workflow/WorkFlowUtils/viewFormUtils';
import { downloadAttachmentToCache } from '../src/services/LocalDeviceStorage';
import Strings from '../src/utils/Strings';

jest.mock('@react-native-community/netinfo', () => ({
  __esModule: true,
  default: { fetch: jest.fn() },
}));

jest.mock('../src/services/AuthService', () => ({
  getDivisionMasterForm: jest.fn(),
  getMasterFormFieldValues: jest.fn(),
}));

jest.mock('../src/screens/workflow/WorkFlowUtils/viewFormUtils', () => ({
  getAll: jest.fn(),
  getOne: jest.fn(),
  getPdfFolderPath: () => '/external/ninepack',
}));

jest.mock('../src/services/LocalDeviceStorage', () => ({
  attachmentCachePath: jest.fn(async name => `/external/ninepack/${name}`),
  downloadAttachmentToCache: jest.fn(async (url, name) => `/external/ninepack/${name}`),
  getCompanyLogoPath: jest.fn(),
  toLocalFileName: name => String(name ?? '').replace(/[/\\]/g, '_'),
}));

jest.mock('../src/store/globalStore', () => ({
  useLoginDetailsStore: { getState: () => ({ companyId: 788 }) },
}));
// No sponsor page names in these tests: built-in text passes through unchanged.
jest.mock('../src/Hooks/usePageNames', () => ({ renameText: text => text }));

jest.mock('../src/services/PartsService', () => ({ getRegistryDataAync: jest.fn() }));
jest.mock('../src/sqlDatabase/LocalDbComponents/DbAttachments', () => ({
  getAttachmentsByReferenceIdAndType: jest.fn(async () => []),
}));
jest.mock('../src/utils/MediaUri', () => ({ sniffImageMime: jest.fn() }));
jest.mock('../src/utils/constants', () => ({ notesTagsTypes: {} }));
jest.mock('react-native-html-to-pdf', () => ({ generatePDF: jest.fn() }));

const SERVER_FORM = {
  division_id: 788,
  master_form_id: 3245,
  name: 'work order 1',
  pdf_url: 'https://example.test/form.pdf?sig=x',
  work_order_form: true,
  estimate_form: true,
  equipment_history_form: true,
  proposal_form: false,
};

const SERVER_PDF = {
  success: true,
  data: {
    master_form_id: 3245,
    name: 'work order 1',
    file_name: 'work_order_1_work_order_92070.pdf',
    url: 'https://example.test/print.pdf?sig=y',
  },
};

const online = () => NetInfo.fetch.mockResolvedValue({ isConnected: true });
const offline = () => NetInfo.fetch.mockResolvedValue({ isConnected: false });
const localFlag = flag => getOne.mockResolvedValue({ master_form_id: 3245, name: 'original_work order 1.pdf', flag });

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  RNFS.exists.mockResolvedValue(false);
  getOne.mockResolvedValue(null);
  getAll.mockResolvedValue([]);
  getDivisionMasterForm.mockResolvedValue({ success: true, data: SERVER_FORM, reason: '' });
  getMasterFormFieldValues.mockResolvedValue(SERVER_PDF);
});

describe('loadDivisionMasterForm', () => {
  it('returns the server form when its flag is on and no local flag is saved', async () => {
    online();
    localFlag(null);
    const form = await loadDivisionMasterForm(MASTER_FORM_FLAGS.WORK_ORDER);
    expect(getDivisionMasterForm).toHaveBeenCalledWith(788);
    expect(form?.master_form_id).toBe(3245);
  });

  it('lets a saved local flag override the server flag', async () => {
    online();
    localFlag('0');
    expect(await loadDivisionMasterForm(MASTER_FORM_FLAGS.WORK_ORDER)).toBeNull();
  });

  it('reads a local flag stored as 1.0 (iOS) as on', async () => {
    online();
    getDivisionMasterForm.mockResolvedValue({ success: true, data: { ...SERVER_FORM, estimate_form: false } });
    localFlag(1.0);
    expect((await loadDivisionMasterForm(MASTER_FORM_FLAGS.ESTIMATE))?.master_form_id).toBe(3245);
  });

  it('hides Summary when the server says the division has no form, without using other local forms', async () => {
    online();
    getDivisionMasterForm.mockResolvedValue({ success: false, data: {}, reason: 'Division not found' });
    getAll.mockResolvedValue([{ master_form_id: 999, name: 'other division form', flag: 1 }]);
    expect(await loadDivisionMasterForm(MASTER_FORM_FLAGS.WORK_ORDER)).toBeNull();
    expect(getAll).not.toHaveBeenCalled();
    expect(await AsyncStorage.getItem('divisionMasterForm:788')).toBe('none');
  });

  it('caches the division form without its SAS url', async () => {
    online();
    await loadDivisionMasterForm(MASTER_FORM_FLAGS.WORK_ORDER);
    const cached = JSON.parse(await AsyncStorage.getItem('divisionMasterForm:788'));
    expect(cached.master_form_id).toBe(3245);
    expect(cached.pdf_url).toBeUndefined();
  });

  it('uses the cached division form when offline and skips the API', async () => {
    online();
    await loadDivisionMasterForm(MASTER_FORM_FLAGS.WORK_ORDER);
    getDivisionMasterForm.mockClear();
    offline();
    const form = await loadDivisionMasterForm(MASTER_FORM_FLAGS.WORK_ORDER);
    expect(getDivisionMasterForm).not.toHaveBeenCalled();
    expect(form?.master_form_id).toBe(3245);
  });

  it('uses the cached division form when the request fails', async () => {
    online();
    await loadDivisionMasterForm(MASTER_FORM_FLAGS.WORK_ORDER);
    getDivisionMasterForm.mockRejectedValue(new Error('Network Error'));
    expect((await loadDivisionMasterForm(MASTER_FORM_FLAGS.WORK_ORDER))?.master_form_id).toBe(3245);
  });

  it('stays hidden offline when the server last said there is no form', async () => {
    online();
    getDivisionMasterForm.mockResolvedValue({ success: false, data: {}, reason: 'Division not found' });
    await loadDivisionMasterForm(MASTER_FORM_FLAGS.WORK_ORDER);
    offline();
    getAll.mockResolvedValue([{ master_form_id: 999, name: 'other division form', flag: 1 }]);
    expect(await loadDivisionMasterForm(MASTER_FORM_FLAGS.WORK_ORDER)).toBeNull();
  });

  it('treats an unknown connection state (iOS start-up null) as online', async () => {
    NetInfo.fetch.mockResolvedValue({ isConnected: null });
    await loadDivisionMasterForm(MASTER_FORM_FLAGS.WORK_ORDER);
    expect(getDivisionMasterForm).toHaveBeenCalled();
  });
});

describe('generateWorkOrderSummaryPdf', () => {
  it('downloads the server-filled PDF, always refreshing it, and remembers it for offline', async () => {
    online();
    const result = await generateWorkOrderSummaryPdf({ sono: 92070 });
    expect(getMasterFormFieldValues).toHaveBeenCalledWith({ master_form_id: 3245, work_order_id: 92070 });
    expect(downloadAttachmentToCache).toHaveBeenCalledWith(
      SERVER_PDF.data.url,
      'work_order_1_work_order_92070.pdf',
      null,
      true,
    );
    expect(result).toEqual({
      success: true,
      data: {
        name: 'work_order_1_work_order_92070.pdf',
        path: '/external/ninepack/work_order_1_work_order_92070.pdf',
      },
    });
    expect(await AsyncStorage.getItem('summaryPdf:work_order_id:92070')).toBe('work_order_1_work_order_92070.pdf');
  });

  it('sends the work order id without the iOS ".0"', async () => {
    online();
    await generateWorkOrderSummaryPdf({ sono: '92070.0' });
    expect(getMasterFormFieldValues).toHaveBeenCalledWith({ master_form_id: 3245, work_order_id: 92070 });
  });

  it('puts the record id in the fallback file name when the server sends none', async () => {
    online();
    getMasterFormFieldValues.mockResolvedValue({ success: true, data: { ...SERVER_PDF.data, file_name: undefined } });
    const result = await generateWorkOrderSummaryPdf({ sono: 92070 });
    expect(result.data.name).toBe('work order 1_3245_92070.pdf');
  });

  it('shows the saved copy offline without calling the server', async () => {
    online();
    await generateWorkOrderSummaryPdf({ sono: 92070 });
    jest.clearAllMocks();
    offline();
    RNFS.exists.mockResolvedValue(true);
    const result = await generateWorkOrderSummaryPdf({ sono: 92070 });
    expect(getDivisionMasterForm).not.toHaveBeenCalled();
    expect(getMasterFormFieldValues).not.toHaveBeenCalled();
    expect(result).toMatchObject({
      success: true,
      data: {
        name: 'work_order_1_work_order_92070.pdf',
        path: '/external/ninepack/work_order_1_work_order_92070.pdf',
      },
    });
    expect(result.stale).toBeFalsy();
  });

  it('explains offline that the summary is not saved yet', async () => {
    online();
    await loadDivisionMasterForm(MASTER_FORM_FLAGS.WORK_ORDER);
    offline();
    const result = await generateWorkOrderSummaryPdf({ sono: 92071 });
    expect(result).toEqual({ success: false, reason: Strings.SUMMARY_NOT_SAVED_OFFLINE });
  });

  it('treats a saved entry whose file was deleted as not saved', async () => {
    online();
    await generateWorkOrderSummaryPdf({ sono: 92070 });
    offline();
    RNFS.exists.mockResolvedValue(false);
    const result = await generateWorkOrderSummaryPdf({ sono: 92070 });
    expect(result.success).toBe(false);
  });

  it('falls back to the saved copy, marked stale, when the server fails online', async () => {
    online();
    await generateWorkOrderSummaryPdf({ sono: 92070 });
    getMasterFormFieldValues.mockResolvedValue({ success: false, data: {}, reason: 'Server error' });
    RNFS.exists.mockResolvedValue(true);
    const result = await generateWorkOrderSummaryPdf({ sono: 92070 });
    expect(result.success).toBe(true);
    expect(result.stale).toBe(true);
    expect(result.data.name).toBe('work_order_1_work_order_92070.pdf');
  });

  it('falls back to the saved copy when the download throws', async () => {
    online();
    await generateWorkOrderSummaryPdf({ sono: 92070 });
    downloadAttachmentToCache.mockRejectedValueOnce(new Error('Download failed (HTTP 403)'));
    RNFS.exists.mockResolvedValue(true);
    const result = await generateWorkOrderSummaryPdf({ sono: 92070 });
    expect(result.stale).toBe(true);
  });

  it('returns the server reason when the server fails and nothing is saved', async () => {
    online();
    getMasterFormFieldValues.mockResolvedValue({ success: false, data: {}, reason: 'Work Order not found' });
    const result = await generateWorkOrderSummaryPdf({ sono: 1 });
    expect(result).toEqual({ success: false, reason: 'Work Order not found' });
  });

  it('uses the generic message when the server gives no reason', async () => {
    online();
    getMasterFormFieldValues.mockResolvedValue({ success: true, data: {} });
    const result = await generateWorkOrderSummaryPdf({ sono: 1 });
    expect(result).toEqual({ success: false, reason: Strings.SUMMARY_GENERATE_FAILED });
  });

  it('keeps work order and estimate saved copies apart', async () => {
    online();
    await generateWorkOrderSummaryPdf({ sono: 500 });
    expect(await AsyncStorage.getItem('summaryPdf:estimate_id:500')).toBeNull();
  });
});

describe('generateEstimateSummaryPdf', () => {
  it('sends the estimate id to the server', async () => {
    online();
    getMasterFormFieldValues.mockResolvedValue({
      success: true,
      data: { ...SERVER_PDF.data, file_name: 'work_order_1_estimate_77.pdf' },
    });
    const result = await generateEstimateSummaryPdf({ estimateId: '77.0' });
    expect(getMasterFormFieldValues).toHaveBeenCalledWith({ master_form_id: 3245, estimate_id: 77 });
    expect(result.data.name).toBe('work_order_1_estimate_77.pdf');
    expect(await AsyncStorage.getItem('summaryPdf:estimate_id:77')).toBe('work_order_1_estimate_77.pdf');
  });

  it('says no estimate form is set up when the flag is off', async () => {
    online();
    getDivisionMasterForm.mockResolvedValue({ success: true, data: { ...SERVER_FORM, estimate_form: false } });
    const result = await generateEstimateSummaryPdf({ estimateId: 77 });
    expect(result).toEqual({ success: false, reason: Strings.SUMMARY_NO_ESTIMATE_FORM });
    expect(getMasterFormFieldValues).not.toHaveBeenCalled();
  });
});
