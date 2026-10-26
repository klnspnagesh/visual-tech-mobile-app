import db from '../SqliteMainDb';
import {getTechnicianAync} from '../../services/TechnicianService';
import Strings from '../../utils/Strings';
import { useLoginDetailsStore } from '../../store/globalStore';
import { EventRegister } from 'react-native-event-listeners';

export const TECHNICIANS_SYNCED = 'TECHNICIANS_SYNCED';

export const localdbAllTechnicians = async () => {
  try {
    const allTechnicians = await getTechnicianAync();
    const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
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
          EventRegister.emit(TECHNICIANS_SYNCED);
        }
      );
    } catch (txError) {
      console.error('🔥 Unexpected transaction error:', txError);
    }
  } catch (error) {
    console.error("🔥 Unexpected error in localdbAllTechnicians:", error.message);
  }
};

export const getTechnicianIdByCode = technicianCode =>
  new Promise(resolve => {
    if (!technicianCode) {
      resolve(null);
      return;
    }
    db.transaction(tx => {
      tx.executeSql(
        'SELECT technician_id FROM technician WHERE technician_code = ? LIMIT 1',
        [technicianCode],
        (_, { rows }) => resolve(rows.length > 0 ? rows.item(0)?.technician_id ?? null : null),
        () => {
          resolve(null);
          return false;
        },
      );
    });
  });
