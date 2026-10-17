import {enqueueBulkUpsert, WritePriority} from '../DbWriteQueue';
import {normalizeImageBase64} from '../../screens/workorder/workorder/workOrderUtils/WorkOrderUtils';

/**
 * Contact pictures arrive in whatever shape the server holds — sometimes an
 * empty "data:image/png;base64," or a double-encoded data URI. Store them as the
 * raw base64 we use when posting a contact ourselves, so the local DB and the
 * store (which gets these same objects) both hold a renderable value.
 */
const normalizeContactPictures = records => {
  records.forEach(record => {
    if (record?.tableName !== 'contact' || !Array.isArray(record?.objects)) return;
    record.objects.forEach(contact => {
      if (contact && 'picture' in contact) {
        contact.picture = normalizeImageBase64(contact.picture);
      }
    });
  });
};

/**
 * Socket pushes share the one write queue with the API downloads. Two
 * overlapping transactions is how half a payload ends up missing from the
 * tables, and this one is background work, so it stays at NORMAL priority.
 */
const socketInsertBulkObjects = async (tableData, saveFlagForSocketRender) => {
  if (!tableData) {
    return false;
  }
  const indTable = Array.isArray(tableData) ? tableData : [tableData];
  normalizeContactPictures(indTable);

  const committed = await enqueueBulkUpsert(indTable, {
    priority: WritePriority.NORMAL,
  });

  // Only tell the UI to re-render once the rows are actually readable.
  if (committed && typeof saveFlagForSocketRender === 'function') {
    try {
      await saveFlagForSocketRender({
        flag: true,
        data: indTable,
      });
    } catch (error) {
      console.error('Error in socketInsertBulkObjects:', error);
    }
  }

  return committed;
};

export default socketInsertBulkObjects;
