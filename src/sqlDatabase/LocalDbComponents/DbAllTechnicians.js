import db from '../SqliteMainDb';
import {getTechnicianAync} from '../../services/TechnicianService';
import Strings from '../../utils/Strings';
import {getUserFromStorageAsync} from '../../services/LocalStorage';

export const localdbAllTechnicians = async () => {
  try {
    const allTechnicians = await getTechnicianAync();
    const loggedInSponsor = await getUserFromStorageAsync(Strings.SPONSOR);
    if (!allTechnicians?.data?.length) {
      return;
    }

    // Build the SQL placeholders array
    const placeholders = allTechnicians?.data.map(() => `(?, ?, ?, ?, ?,?,?)`).join(',');

    // Build the flat parameters array
    const params = allTechnicians?.data.flatMap(item => [
      item?.technician_id || null,
      item?.name || null,
      item?.email || "", // safe for NOT NULL
      item?.phone || null,
      loggedInSponsor || null,
      item?.division_id || null,
      item?.technician_code || null
    ]);

    const insertQuery = `INSERT OR REPLACE INTO technician (technician_id, name, email, phone, sponsor_id,division_id,technician_code) VALUES ${placeholders}`;

    try {
      db.transaction(
        tx => {
          tx.executeSql(
            insertQuery,
            params,
            (_, result) => {
              console.log('✅ Technicians inserted successfully', result);
            },
            (_, error) => {
              console.error('🔥 SQL execution error:', error);
              return true; // prevents the transaction from rolling back
            }
          );
        },
        error => {
          console.error('🔥 Transaction error:', error);
        },
        () => {
          console.log('✅ Transaction completed successfully');
        }
      );
    } catch (txError) {
      console.error('🔥 Unexpected transaction error:', txError);
    }
  } catch (error) {
    console.error("🔥 Unexpected error in localdbAllTechnicians:", error.message);
  }
};
