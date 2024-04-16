import db from '../SqliteMainDb';
import {
  getSponsorAync,
  getSponsorMaintenanceAync,
} from '../../services/SponsorService';

export const localdbSponsorMaintanance = async () => {
  const sponsorMaintenance = await getSponsorMaintenanceAync();

  const sponsorMaintainanceData = sponsorMaintenance?.data;

  try {
    db.transaction(tx => {
      tx.executeSql(
        `INSERT INTO sponsor_maintenance(
              sponsor_id,
              package_id,
               field_name,
               browse_data
                ) VALUES (?, ?, ?, ?) ON CONFLICT (sponsor_id) DO UPDATE SET
                sponsor_id = excluded.sponsor_id,
                package_id = excluded.package_id,
                field_name = excluded.field_name,
                browse_data = excluded.browse_data
                 `,
        [
          sponsorMaintainanceData.sponsor_id,
          sponsorMaintainanceData.package_id,
          sponsorMaintainanceData.field_name,
          JSON.stringify(sponsorMaintainanceData.browse_data),
        ],
        (tx, results) => {},
        error => {},
      );
    });
  } catch (error) {}
};
