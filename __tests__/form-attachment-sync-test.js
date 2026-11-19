import RNFS from 'react-native-fs';
import NetInfo from '@react-native-community/netinfo';
import {
  formPdfFileName,
  syncFormPdfFromStepAttachment,
} from '../src/screens/workflow/WorkFlowUtils/formAttachmentSync';
import { downloadAttachmentToCache } from '../src/services/LocalDeviceStorage';

// Rows the attachment table query returns
let mockDbRows = [];
jest.mock('../src/sqlDatabase/SqliteMainDb', () => ({
  __esModule: true,
  default: {
    transaction: fn =>
      fn({
        executeSql: (query, params, ok) => ok(null, { rows: { raw: () => mockDbRows } }),
      }),
  },
}));

jest.mock('../src/utils/constants', () => ({ notesTagsTypes: { work_order_step: 102 } }));

jest.mock('../src/services/AttachmentServices', () => ({
  resolveAttachmentDownloadUrl: attachment =>
    [attachment?.original_path_url, attachment?.path_url].find(
      url => typeof url === 'string' && url.startsWith('http'),
    ) ?? null,
}));

jest.mock('../src/services/LocalDeviceStorage', () => ({
  toLocalFileName: name => String(name ?? '').replace(/[/\\]/g, '_'),
  downloadAttachmentToCache: jest.fn(),
}));

jest.mock('@react-native-community/netinfo', () => ({
  __esModule: true,
  default: { fetch: jest.fn(() => Promise.resolve({ isConnected: true })) },
}));

// A device's files: path -> { size, mtime (ms) }
let files;
const FORM = '/external/ninepack/Form_X.pdf';
const SYNCED = '/external/ninepack/55_Form_X.pdf';
const step = { workorder_step_id: 9, attachment_list: [] };

beforeEach(() => {
  jest.clearAllMocks();
  mockDbRows = [];
  files = new Map();
  RNFS.stat.mockImplementation(path =>
    files.has(path)
      ? Promise.resolve({ size: files.get(path).size, mtime: new Date(files.get(path).mtime) })
      : Promise.reject(new Error('no file')),
  );
  RNFS.unlink.mockImplementation(path => {
    files.delete(path);
    return Promise.resolve();
  });
  RNFS.copyFile.mockImplementation((from, to) => {
    if (!files.has(from)) return Promise.reject(new Error('no source'));
    files.set(to, { ...files.get(from), copiedFrom: from });
    return Promise.resolve();
  });
  RNFS.moveFile.mockImplementation((from, to) => {
    files.set(to, files.get(from));
    files.delete(from);
    return Promise.resolve();
  });
  NetInfo.fetch.mockResolvedValue({ isConnected: true });
});

describe('formPdfFileName', () => {
  it('names a form file the way resolvePdfFileName does', () => {
    expect(formPdfFileName('Form_X')).toBe('Form_X.pdf');
    expect(formPdfFileName('Form_X.PDF')).toBe('Form_X.PDF');
    expect(formPdfFileName('Low Production/Freeze-up.pdf')).toBe('Low Production_Freeze-up.pdf');
    expect(formPdfFileName(null)).toBeNull();
  });
});

describe('syncFormPdfFromStepAttachment', () => {
  it('does nothing when the step has no attachment of that name', async () => {
    mockDbRows = [{ id: 55, file_name: 'Other.pdf', original_path_url: SYNCED }];
    files.set(SYNCED, { size: 10, mtime: 2000 });

    expect(await syncFormPdfFromStepAttachment(step, 'Form_X.pdf', FORM)).toBe(false);
    expect(RNFS.copyFile).not.toHaveBeenCalled();
    expect(files.has(FORM)).toBe(false);
  });

  it('copies the synced attachment in when the form file is missing', async () => {
    mockDbRows = [{ id: 55, file_name: 'Form_X.pdf', original_path_url: SYNCED }];
    files.set(SYNCED, { size: 10, mtime: 2000 });

    expect(await syncFormPdfFromStepAttachment(step, 'Form_X.pdf', FORM)).toBe(true);
    expect(files.get(FORM).copiedFrom).toBe(SYNCED);
    expect(files.has(`${FORM}.sync`)).toBe(false);
  });

  it('replaces an older form file with a newer synced attachment', async () => {
    mockDbRows = [{ id: 55, file_name: 'Form_X', original_path_url: `file://${SYNCED}` }];
    files.set(FORM, { size: 10, mtime: 1000 });
    files.set(SYNCED, { size: 10, mtime: 2000 });

    expect(await syncFormPdfFromStepAttachment(step, 'Form_X.pdf', FORM)).toBe(true);
    expect(files.get(FORM).copiedFrom).toBe(SYNCED);
  });

  it('keeps a form file edited here after the attachment arrived', async () => {
    mockDbRows = [{ id: 55, file_name: 'Form_X.pdf', original_path_url: SYNCED }];
    files.set(FORM, { size: 10, mtime: 3000 });
    files.set(SYNCED, { size: 10, mtime: 2000 });

    expect(await syncFormPdfFromStepAttachment(step, 'Form_X.pdf', FORM)).toBe(false);
    expect(RNFS.copyFile).not.toHaveBeenCalled();
  });

  it('ignores an attachment entry that points at the form file itself', async () => {
    const ownStep = {
      ...step,
      attachment_list: [{ attachment_name: 'Form_X.pdf', file_path: `file://${FORM}` }],
    };
    files.set(FORM, { size: 10, mtime: 1000 });

    expect(await syncFormPdfFromStepAttachment(ownStep, 'Form_X.pdf', FORM)).toBe(false);
    expect(RNFS.copyFile).not.toHaveBeenCalled();
  });

  it('reads the step attachment list when the table has no row yet', async () => {
    const syncedStep = {
      ...step,
      attachment_list: [{ attachment_name: 'Form_X.pdf', original_path_url: SYNCED }],
    };
    files.set(SYNCED, { size: 10, mtime: 2000 });

    expect(await syncFormPdfFromStepAttachment(syncedStep, 'Form_X.pdf', FORM)).toBe(true);
    expect(files.get(FORM).copiedFrom).toBe(SYNCED);
  });

  it('leaves the form file untouched when the copy fails', async () => {
    mockDbRows = [{ id: 55, file_name: 'Form_X.pdf', original_path_url: SYNCED }];
    files.set(FORM, { size: 10, mtime: 1000 });
    files.set(SYNCED, { size: 10, mtime: 2000 });
    RNFS.copyFile.mockRejectedValueOnce(new Error('disk full'));
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});

    expect(await syncFormPdfFromStepAttachment(step, 'Form_X.pdf', FORM)).toBe(false);
    expect(files.get(FORM)).toEqual({ size: 10, mtime: 1000 });
    warn.mockRestore();
  });

  it('downloads the attachment when it is not on the device and online', async () => {
    mockDbRows = [{ id: '55.0', file_name: 'Form_X.pdf', original_path_url: 'https://blob/form_x.pdf?sv=1' }];
    downloadAttachmentToCache.mockImplementation(async () => {
      files.set(SYNCED, { size: 10, mtime: 2000 });
      return SYNCED;
    });

    expect(await syncFormPdfFromStepAttachment(step, 'Form_X.pdf', FORM)).toBe(true);
    expect(downloadAttachmentToCache).toHaveBeenCalledWith('https://blob/form_x.pdf?sv=1', 'Form_X.pdf', '55');
    expect(files.get(FORM).copiedFrom).toBe(SYNCED);
  });

  it('does not download while offline', async () => {
    mockDbRows = [{ id: 55, file_name: 'Form_X.pdf', original_path_url: 'https://blob/form_x.pdf?sv=1' }];
    NetInfo.fetch.mockResolvedValue({ isConnected: false });

    expect(await syncFormPdfFromStepAttachment(step, 'Form_X.pdf', FORM)).toBe(false);
    expect(downloadAttachmentToCache).not.toHaveBeenCalled();
  });

  it('falls back quietly when the download fails', async () => {
    mockDbRows = [{ id: 55, file_name: 'Form_X.pdf', original_path_url: 'https://blob/form_x.pdf?sv=1' }];
    downloadAttachmentToCache.mockRejectedValue(new Error('HTTP 403'));
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});

    expect(await syncFormPdfFromStepAttachment(step, 'Form_X.pdf', FORM)).toBe(false);
    expect(files.has(FORM)).toBe(false);
    warn.mockRestore();
  });

  it('skips steps without an id', async () => {
    expect(await syncFormPdfFromStepAttachment({}, 'Form_X.pdf', FORM)).toBe(false);
    expect(RNFS.stat).not.toHaveBeenCalled();
  });
});
