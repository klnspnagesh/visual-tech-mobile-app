import RNFS from 'react-native-fs';
import { getSignatureSignerName, saveWoSignature } from '../src/services/WoSignatureService';
import { getAttachmentsByReferenceIdAndType } from '../src/sqlDatabase/LocalDbComponents/DbAttachments';
import { uploadMediaToBlob } from '../src/services/AttachmentServices';
import { storeLocalDeviceAttachments } from '../src/services/LocalDeviceStorage';

jest.mock('../src/utils/constants', () => ({
  completedStatus: ['COMPL'],
  notesTagsTypes: { work_order_pre_signature: 104, work_order_post_signature: 105 },
}));
jest.mock('../src/sqlDatabase/LocalDbComponents/DbWorkOrderoffline', () => ({
  getLocalWorkOrderStatus: jest.fn(),
  getStatusData: jest.fn(),
}));
jest.mock('../src/sqlDatabase/LocalDbComponents/DbAttachments', () => ({
  getAttachmentsByReferenceIdAndType: jest.fn(),
}));
jest.mock('../src/services/Uuid', () => ({ generateUuidGlobal: jest.fn(async () => 'uuid-1') }));
jest.mock('../src/services/LocalDeviceStorage', () => ({
  storeLocalDeviceAttachments: jest.fn(async name => `/external/ninepack/${name}`),
}));
jest.mock('../src/services/AttachmentServices', () => ({
  uploadMediaToBlob: jest.fn(async () => {}),
  sanitizeDisplayName: name => String(name ?? '').trim().slice(0, 60),
}));

const SIGNATURE = 'data:image/png;base64,AAAA';
const uploadMeta = () => uploadMediaToBlob.mock.calls[0][1];

beforeEach(() => {
  jest.clearAllMocks();
  getAttachmentsByReferenceIdAndType.mockResolvedValue([]);
});

describe('getSignatureSignerName', () => {
  it.each([
    ['Test Pre_1.png', 'Test Pre'],
    ['Test Post_2.png', 'Test Post'],
    ['ABC AUTOMOTIVE_20261119T190312345.png', 'ABC AUTOMOTIVE'],
    ['Nagesh', 'Nagesh'],
    ['', ''],
  ])('reads %p as %p', (fileName, expected) => {
    expect(getSignatureSignerName({ file_name: fileName })).toBe(expected);
  });

  it('returns an empty name for a missing attachment', () => {
    expect(getSignatureSignerName(undefined)).toBe('');
  });
});

describe('saveWoSignature', () => {
  it('saves a pre-work signature as <Name>_1.png on the work order', async () => {
    await saveWoSignature({ sono: 92070, stageKey: 'pre', signatureData: SIGNATURE, signedByName: 'Test Pre' });
    expect(storeLocalDeviceAttachments).toHaveBeenCalledWith('original_Test Pre_1.png', 'AAAA');
    expect(uploadMeta()).toMatchObject({
      reference_id: '92070',
      reference_type: 104,
      work_order_id: '92070',
      file_type: 'Signature',
      file_name: 'Test Pre_1.png',
      existing_attachment_id: null,
    });
    expect(uploadMeta()).not.toHaveProperty('attachment_id');
  });

  it('saves a post-work signature as <Name>_2.png', async () => {
    await saveWoSignature({ sono: 92070, stageKey: 'post', signatureData: SIGNATURE, signedByName: 'Test Post' });
    expect(uploadMeta()).toMatchObject({ reference_type: 105, file_name: 'Test Post_2.png' });
  });

  it('uses the work order id as the name when none is typed', async () => {
    await saveWoSignature({ sono: '92070.0', stageKey: 'pre', signatureData: SIGNATURE, signedByName: '  ' });
    expect(uploadMeta().file_name).toBe('92070_1.png');
  });

  it('updates the latest real server record when re-signing', async () => {
    getAttachmentsByReferenceIdAndType.mockResolvedValue([
      { attachment_id: 501, created_date: '2026-11-18T10:00:00Z' },
      { attachment_id: 502, created_date: '2026-11-19T10:00:00Z' },
    ]);
    await saveWoSignature({ sono: 92070, stageKey: 'pre', signatureData: SIGNATURE, signedByName: 'Nagesh' });
    expect(uploadMeta()).toMatchObject({ attachment_id: 502, existing_attachment_id: 502 });
  });

  it('accepts an attachment id stored as "502.0" (iOS) as a real server id', async () => {
    getAttachmentsByReferenceIdAndType.mockResolvedValue([
      { attachment_id: '502.0', created_date: '2026-11-19T10:00:00Z' },
    ]);
    await saveWoSignature({ sono: 92070, stageKey: 'pre', signatureData: SIGNATURE, signedByName: 'Nagesh' });
    expect(uploadMeta()).toMatchObject({ attachment_id: 502, existing_attachment_id: 502 });
  });

  it('does not send an offline uuid as the attachment id', async () => {
    getAttachmentsByReferenceIdAndType.mockResolvedValue([
      { attachment_id: '3f2a9c1e-uuid', created_date: '2026-11-19T10:00:00Z' },
    ]);
    await saveWoSignature({ sono: 92070, stageKey: 'pre', signatureData: SIGNATURE, signedByName: 'Nagesh' });
    expect(uploadMeta()).not.toHaveProperty('attachment_id');
    expect(uploadMeta().existing_attachment_id).toBeNull();
  });

  it('deletes the old local files but keeps the ones still in use', async () => {
    const previous = [
      {
        attachment_id: 502,
        created_date: '2026-11-19T10:00:00Z',
        original_path_url: 'file:///external/ninepack/original_Old_1.png',
        thumbnail_url: 'https://example.test/thumb.png?sig=z',
      },
    ];
    getAttachmentsByReferenceIdAndType
      .mockResolvedValueOnce(previous)
      .mockResolvedValueOnce([{ original_path_url: '/external/ninepack/original_Nagesh_1.png' }]);
    await saveWoSignature({ sono: 92070, stageKey: 'pre', signatureData: SIGNATURE, signedByName: 'Nagesh' });
    expect(RNFS.unlink).toHaveBeenCalledWith('/external/ninepack/original_Old_1.png');
    expect(RNFS.unlink).not.toHaveBeenCalledWith('/external/ninepack/original_Nagesh_1.png');
    expect(RNFS.unlink).toHaveBeenCalledTimes(1);
  });

  it('keeps the old file when it has the same name as the new one', async () => {
    getAttachmentsByReferenceIdAndType.mockResolvedValue([
      {
        attachment_id: 502,
        created_date: '2026-11-19T10:00:00Z',
        original_path_url: '/external/ninepack/original_Nagesh_1.png',
      },
    ]);
    await saveWoSignature({ sono: 92070, stageKey: 'pre', signatureData: SIGNATURE, signedByName: 'Nagesh' });
    expect(RNFS.unlink).not.toHaveBeenCalled();
  });
});
