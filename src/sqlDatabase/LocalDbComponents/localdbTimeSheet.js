import db from '../SqliteMainDb';
import { getTimeSheetService } from '../../services/StatusChangeService';

export const localdbTimeSheet = async (woId) => {
  console.log('entered', woId)
  // Alert.alert('entered')
  const allRecords = await getTimeSheetService(woId);
  console.log(allRecords, 'allRecordsallRecords')


  //  if (!allRecords) return;

  try {
    allRecords.map((item) =>
      db.transaction(tx => {
        tx.executeSql(
          `INSERT INTO time_sheet (
  work_order_timesheet_id, work_order_id, sponsor_id, start_time, end_time,
  created_date, manual_start_time, manual_end_time,
  status, interface_number, technician_code, reference_id, reference_type
)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
ON CONFLICT(work_order_timesheet_id) DO UPDATE SET
work_order_timesheet_id = excluded.work_order_timesheet_id,
  work_order_id = excluded.work_order_id,
  sponsor_id = excluded.sponsor_id,
  start_time = excluded.start_time,
  end_time = excluded.end_time,
  created_date = excluded.created_date,
  manual_start_time = excluded.manual_start_time,
  manual_end_time = excluded.manual_end_time,
  status = excluded.status,
  interface_number = excluded.interface_number,
  technician_code = excluded.technician_code,
  reference_id = excluded.reference_id,
  reference_type = excluded.reference_type;
        `,
          [
            item?.work_order_timesheet_id,
            item?.work_order_id,//sending from api
            item?.sponsor_id,//sending from api
            item?.start_time,//sending from api
            item?.end_time,//sending from api
            item?.created_date,//sending from api
            item?.manual_start_time || null,//sending from api
            item?.manual_end_time,//sending from api
            item?.timesheet_status,//sending from api
            item?.timesheet_interface_number,//sending from api
            item?.technician_code,//sending from api
            item?.reference_id,
            item?.reference_type,

          ],
          (tx, results) => {
            console.log(results, 'aksjdhakjsdghsagd')
          },
          error => {
            console.log(error, 'line71')
          }
        );
      })
    )
  } catch (error) {
    console.log(error, 'line76')
  }
};

