import { enqueueBulkUpsert, WritePriority } from './DbWriteQueue';

// Attachment rows are written by DbAttachments once the files are on disk.
const SKIP_TABLES = ['attachment'];

/**
 * @param tableData [{tableName, objects}]
 * @param options   {priority} - pass WritePriority.HIGH when a screen is blocked
 *                  on these rows, so the write jumps the queue.
 */
const insertOrReplaceBulkObjects = async (tableData, options = {}) => {
  if (!tableData) {
    return false;
  }
  return enqueueBulkUpsert(tableData, { ...options, skipTables: SKIP_TABLES });
};

export const insertOrReplaceCrticalData = async (
  tableName,
  objects,
  options = {},
) => {
  if (!objects || objects.length === 0) {
    return false;
  }
  return enqueueBulkUpsert([{ tableName, objects }], options);
};

export { WritePriority };

export default insertOrReplaceBulkObjects;
