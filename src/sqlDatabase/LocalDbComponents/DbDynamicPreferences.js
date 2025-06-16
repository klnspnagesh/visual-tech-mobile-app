import {getUserFromStorageAsync} from '../../services/LocalStorage';
import Strings from '../../utils/Strings';
import db from '../SqliteMainDb';

export const getDynamicPreferences = async preference_name => {
  const division_id = await getUserFromStorageAsync(Strings.DIVISION_ID);
  console.log(division_id, 'division_id');

  // ✅ Sanitize and restrict allowed columns to prevent SQL injection
  const allowedColumns = [
    'equipment_preferences',
    'work_order_preferences',
    'customer_preferences',
    'contact_preferences',
  ];
  if (!allowedColumns.includes(preference_name)) {
    throw new Error(`Invalid preference name: ${preference_name}`);
  }

  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT ${preference_name} FROM division WHERE division_id = ?`,
        [Number(division_id)],
        (_, results) => {
          if (results.rows.length > 0) {
            const preferences = [];
            for (let i = 0; i < results.rows.length; i++) {
              preferences.push(results.rows.item(i));
            }
            resolve(preferences);
          } else {
            resolve([]);
          }
        },
        (_, error) => {
          console.error('SQL error fetching preferences:', error);
          reject(error);
        },
      );
    });
  });
};

export const fieldsShowHidePreference = (fields, type) => {
  console.log(fields, 'fields');
  const updatedFields = {};

  fields.forEach(item => {
    if (type === 'Add') {
      updatedFields[item?.name] = item?.create === true;
    } else if (type === 'Edit') {
      updatedFields[item?.name] = item?.edit === true;
    } else if (type === 'View') {
      item?.view === true;
    }
  });
  return updatedFields;
};
