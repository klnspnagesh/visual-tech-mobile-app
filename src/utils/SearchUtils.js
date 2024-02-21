import db from '../sqlDatabase/SqliteMainDb';
import Strings from './Strings';

export const searchEquipmentFilter = (
  text,
  woListforFilter,
  setWorkOrderList,
  setSearch,
) => {
  const searchResults = text
    ? [...woListforFilter].filter(item => {
        const searchKeys = [Strings.EQUIPMENTMODAL, Strings.SERIALNUMBERS];
        return searchKeys.some(key => {
          const itemValue =
            item[key] != null ? item[key].toString().toLowerCase() : '';
          return itemValue.includes(text.toLowerCase());
        });
      })
    : woListforFilter;

  setWorkOrderList(searchResults);
  setSearch(text);
};

export const searchNotesFilter = (
  text,
  noteListforFilter,
  setNoteList,
  setSearch,
) => {
  const searchResults = text
    ? [...noteListforFilter].filter(item => {
        const searchKeys = [Strings.CONTENT, Strings.TITLE];
        return searchKeys.some(key => {
          const itemValue =
            item[key] != null ? item[key].toString().toLowerCase() : '';
          return itemValue.includes(text.toLowerCase());
        });
      })
    : noteListforFilter;

  setNoteList(searchResults);
  setSearch(text);
};

export const updateOfflineStatus = (workOrderId, newStatus) => {
  console.log(workOrderId, newStatus, 'line47');
  const sql = 'UPDATE work_order SET status = ? WHERE work_order_id = ?';

  // Start a new database transaction
  db.transaction(tx => {
    // Execute the SQL statement with parameters
    tx.executeSql(
      sql,
      [newStatus, workOrderId],
      // Success callback
      () => {
        console.log('Work order status updated successfully.');
      },
      // Error callback
      (tx, error) => {
        console.error('Error updating work order status: ', error);
      },
    );
  });
};
