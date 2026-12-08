import { setPrefrences, useLoginDetailsStore } from '../../store/globalStore';
import {PREFERENCES} from '../../utils/constants';
import Strings from '../../utils/Strings';
import db from '../SqliteMainDb';

export const getDynamicPreferences = async preference_name => {
  const division_id = useLoginDetailsStore.getState()?.[Strings.COMPANYID];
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

// The logged-in division's row, or null. Its columns come from the server.
export const fetchDivisionDetails = () => {
  const division_id = useLoginDetailsStore.getState()?.[Strings.COMPANYID];
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM division WHERE division_id = ? LIMIT 1',
        [division_id || 0],
        (_, {rows}) => resolve(rows.length ? rows.item(0) : null),
        (_, error) => reject(error),
      );
    });
  });
};

export const upsertDivision = (data_object, preference_type) => {
  const columnMap = {
    workorder: PREFERENCES.WorkOrder,
    equipment: PREFERENCES.Equipment,
    customer: PREFERENCES.Customer,
    contact: PREFERENCES.Contact,
  };

  const columnName = columnMap[preference_type?.toLowerCase()];
  const division_id = data_object?.division_id;
  const preference_data = data_object[columnName];
  if (!columnName) {
    console.warn(`Unknown preference_type: ${preference_type}`);
    return Promise.resolve(null);
  }

  if(preference_type === 'workorder'){
    setPrefrences({work_order: preference_data})
  }else{
    setPrefrences({[preference_type]: preference_data})
  }

  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `UPDATE division SET ${columnName} = ? WHERE division_id = ?`,
        [JSON.stringify(preference_data), division_id],
        (_, result) => {
          resolve(result);
        },
        (_, error) => {
          console.error(
            `[updateDivisionPreference] SQL error updating ${columnName}:`,
            error,
          );
          reject(error);
        },
      );
    });
  });
};
