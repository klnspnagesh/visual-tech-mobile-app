import {enqueueBulkUpsert, WritePriority} from '../DbWriteQueue';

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
