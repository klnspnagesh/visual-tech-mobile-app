import db from '../SqliteMainDb';
import {
  getSponsorAync,
  getSponsorMaintenanceAync,
} from '../../services/SponsorService';

export const localdbSponsorMaintanance = async () => {
  const sponsorMaintenance = await getSponsorMaintenanceAync();

  const sponsorMaintainanceData = sponsorMaintenance?.data;
  console.log(sponsorMaintainanceData, 'sponsorMaintainanceData');
  try {
    db.transaction(tx => {
      // Insert statement
      tx.executeSql(
        `INSERT INTO sponsor_maintenance (
          sponsor_id,
          package_id,
          field_name,
          browse_data,
          sponsor_maintenance_id
        ) VALUES (?, ?, ?, ?, ?) 
        ON CONFLICT (sponsor_maintenance_id) DO UPDATE SET
          package_id = excluded.package_id,
          field_name = excluded.field_name,
          browse_data = excluded.browse_data,
          sponsor_id = excluded.sponsor_id`,
        [
          sponsorMaintainanceData.sponsor_id,
          sponsorMaintainanceData.package_id,
          sponsorMaintainanceData.field_name,
          JSON.stringify(sponsorMaintainanceData.browse_data),
          sponsorMaintainanceData.sponsor_maintenance_id,
        ],
        (tx, results) => {
          console.log(results, 'insertiondata');
          // Select statement after insertion
          tx.executeSql(
            'SELECT * FROM sponsor_maintenance',
            [],
            (tx, result) => {
              console.log(result, 'sponsorline237676');
              const sponsorMaintenanceArray = [];
              for (let i = 0; i < result.rows.length; i++) {
                sponsorMaintenanceArray.push(result.rows.item(i));
              }
              console.log(sponsorMaintenanceArray, 'servicemaintenance');
              // You can use the sponsorMaintenanceArray here or resolve a promise if needed
            },
            error => {
              console.error(error);
            },
          );
        },
        error => {
          console.error(error);
        },
      );
    });
  } catch (error) {
    console.log(error, 'line454');
  }
};
