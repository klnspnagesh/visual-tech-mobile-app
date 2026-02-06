import db from '../SqliteMainDb';
import { getTimeSheetService } from '../../services/StatusChangeService';

export const localdbTimeSheet = async (woId) => {
  // Alert.alert('entered')
  const allRecords = await getTimeSheetService(woId);
  //  if (!allRecords) return;

  try {
    allRecords?.objects.forEach(async (item) => {
      await insertOrUpdateTimeSheetFromStatusChange(item);
    }
    )
  } catch (error) {
  }
};

export const insertOrUpdateTimeSheetFromStatusChange = async (item) => {
  if (!item?.work_order_timesheet_id) return;

  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `
        INSERT INTO time_sheet (
          work_order_timesheet_id,
          work_order_id,
          sponsor_id,
          start_time,
          end_time,
          created_date,
          manual_start_time,
          manual_end_time,
          status,
          technician_code,
          reference_id,
          reference_type,
          assignment_id
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(work_order_timesheet_id)
        DO UPDATE SET
          work_order_id        = excluded.work_order_id,
          sponsor_id           = excluded.sponsor_id,
          start_time           = excluded.start_time,
          end_time             = excluded.end_time,
          created_date         = excluded.created_date,
          manual_start_time    = excluded.manual_start_time,
          manual_end_time      = excluded.manual_end_time,
          status               = excluded.status,
          technician_code      = excluded.technician_code,
          reference_id         = excluded.reference_id,
          reference_type       = excluded.reference_type,
          assignment_id        = excluded.assignment_id
        `,
        [
          item.work_order_timesheet_id,
          item.work_order_id,
          item.sponsor_id,
          item.start_time,
          item.end_time,
          item.created_date,
          item.manual_start_time || null,
          item.manual_end_time || null,
          item.status || item.timesheet_status,
          item.technician_code,
          item.reference_id,
          item.reference_type,
          Number(item.assignment_id) 
        ],
        (_, result) => {
          resolve(result.rowsAffected);
        },
        (_, error) => {
          reject(error);
          return false;
        }
      );
    });
  });
};



export const upsertTimeSheet = async (data) => {
  const {
    work_order_timesheet_id,
    work_order_id,
    sponsor_id,
    start_time,
    end_time,
    created_date,
    manual_start_time,
    manual_end_time,
    status,
    technician_code,
    reference_id,
    reference_type,
    is_started_workflow,
    assignment_id
  } = data;

  const deactivateOthersQuery = `
    UPDATE time_sheet
    SET is_started_workflow = 0
    WHERE reference_id != ?
  `;

  const upsertQuery = `
    INSERT INTO time_sheet (
      work_order_timesheet_id,
      work_order_id,
      sponsor_id,
      start_time,
      end_time,
      created_date,
      manual_start_time,
      manual_end_time,
      status,
      technician_code,
      reference_id,
      reference_type,
      is_started_workflow,
      assignment_id
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(work_order_timesheet_id)
    DO UPDATE SET
      work_order_id       = excluded.work_order_id,
      sponsor_id          = excluded.sponsor_id,
      start_time          = excluded.start_time,
      end_time            = excluded.end_time,
      created_date        = excluded.created_date,
      manual_start_time   = excluded.manual_start_time,
      manual_end_time     = excluded.manual_end_time,
      status              = excluded.status,
      technician_code     = excluded.technician_code,
      reference_id        = excluded.reference_id,
      reference_type      = excluded.reference_type,
      is_started_workflow = excluded.is_started_workflow,
      assignment_id       = excluded.assignment_id
  `;

  const upsertParams = [
    work_order_timesheet_id,
    work_order_id,
    sponsor_id,
    start_time,
    end_time,
    created_date,
    manual_start_time,
    manual_end_time,
    status,
    technician_code,
    reference_id,
    reference_type,
    is_started_workflow,
    Number(assignment_id)
  ];

  return new Promise((resolve, reject) => {
    db.transaction(tx => {

      // 1️⃣ Deactivate others ONLY if this one is started
      if (is_started_workflow === '1' || is_started_workflow === 1) {
        tx.executeSql(
          deactivateOthersQuery,
          [reference_id],
        );
      }

      // 2️⃣ Upsert current row
      tx.executeSql(
        upsertQuery,
        upsertParams,
        (_, result) => resolve(result),
        (_, error) => {
          reject(error);
          return false;
        }
      );
    });
  });
};


