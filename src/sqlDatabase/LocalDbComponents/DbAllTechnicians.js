import db from '../SqliteMainDb';
import {getTechnicianAync} from '../../services/TechnicianService';
import Strings from '../../utils/Strings';
import {getUserFromStorageAsync} from '../../services/LocalStorage';

export const localdbAllTechnicians = async () => {
  try {
    const allTechnicians = await getTechnicianAync();
    const loggedInSponsor = await getUserFromStorageAsync(Strings.SPONSOR);

    if (!allTechnicians?.data?.length) {
      console.log("⚠ No technicians found to insert");
      return;
    }

    console.log(`🚀 Starting batch UPSERT for ${allTechnicians.data.length} technicians`);

    // Build the SQL placeholders array
    const placeholders = allTechnicians.data.map(() => `(?, ?, ?, ?, ?)`).join(',');

    // Build the flat parameters array
    const params = allTechnicians.data.flatMap(item => [
      item?.id || null,
      item?.name || null,
      item?.email || "", // safe for NOT NULL
      item?.phone || null,
      loggedInSponsor || null
    ]);

    const insertQuery = `INSERT OR REPLACE INTO technician (id, name, email, phone, sponsor_id) VALUES ${placeholders}`;

    db.transaction(
      tx => {
        tx.executeSql(insertQuery, params);
      },
      error => console.error("❌ Batch UPSERT failed:", error.message),
      () => console.log("✅ Batch UPSERT completed successfully (no explicit loop)")
    );

  } catch (error) {
    console.error("🔥 Unexpected error in localdbAllTechnicians:", error.message);
  }
};
