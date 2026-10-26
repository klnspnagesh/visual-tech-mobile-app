import db from '../SqliteMainDb';

/**
 * Options for a "Browse" additional field: the parsed `browse_details` of the
 * `browse` row (same source as utils/BrowseDropdownTemp). Resolves [] when the
 * row is missing or unreadable.
 *
 * Each option: { field_id, name }
 */
export const getBrowseOptions = browseId =>
  new Promise(resolve => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT browse_details FROM browse WHERE browse_id = ?',
        [browseId],
        (_tx, result) => {
          if (result.rows.length === 0) {
            resolve([]);
            return;
          }
          try {
            const parsed = JSON.parse(result.rows.item(0).browse_details);
            resolve(Array.isArray(parsed) ? parsed : []);
          } catch (error) {
            console.error('Error parsing browse_details:', error);
            resolve([]);
          }
        },
        (_tx, error) => {
          console.error('Error loading browse options:', error);
          resolve([]);
          return false;
        },
      );
    });
  });
