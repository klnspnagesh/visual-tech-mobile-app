import db from '../SqliteMainDb';
import Strings from '../../utils/Strings';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import {getPreferenceAync} from '../../services/PreferenceService';

export const downloadPreferences = async () => {
  try {
    const allPreferences = await getPreferenceAync();
    console.log(allPreferences, 'allPreferences>>>>>>>');
    await insertOrReplaceBulkObjects(allPreferences?.data);

    // allTechnicians.data.forEach(item => {
    //   db.transaction(
    //     tx => {
    //       tx.executeSql(
    //         `INSERT OR REPLACE INTO technician (id, name, email, phone, sponsor_id)
    //          VALUES (?, ?, ?, ?, ?)`,
    //         [item?.id, item?.name, item?.email, item?.phone, loggedInSponsor],
    //         (_tx, results) => {
    //           if (results.rowsAffected > 0) {
    //           } else {
    //           }
    //         },
    //         (_tx, error) => {
    //           console.error(
    //             `SQL Error for technician: ${item?.id}`,
    //             error.message,
    //           );
    //         },
    //       );
    //     },
    //     error => {
    //       console.error(
    //         `Transaction error for technician ${item?.id}:`,
    //         error.message,
    //       );
    //     },
    //   );
    // });
  } catch (error) {
    console.error('Error in localdbAllTechnicians:', error.message);
  }
};
