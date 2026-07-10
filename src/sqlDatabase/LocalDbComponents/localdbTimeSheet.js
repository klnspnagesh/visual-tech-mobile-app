import db from '../SqliteMainDb';
import { getTimeSheetService } from '../../services/StatusChangeService';

export const localdbTimeSheet = async (woId) => {
  // Alert.alert('entered')
  const allRecords = await getTimeSheetService(woId);
  //  if (!allRecords) return;
  try {
    // Handle activity_line table
    if (allRecords?.activity_line?.objects) {
      allRecords.activity_line.objects.forEach(async (item) => {
        await insertOrUpdateTimeSheetFromStatusChange(item, 'activity_line');
      });
    }

    // Handle workflow_activity table
    if (allRecords?.workflow_activity?.objects) {
      allRecords.workflow_activity.objects.forEach(async (item) => {
        await insertOrUpdateTimeSheetFromStatusChange(item, 'workflow_activity');
      });
    }
  } catch (error) {
    console.error('Error in localdbTimeSheet:', error);
  }
};

export const insertOrUpdateTimeSheetFromStatusChange = async (item, tableName = 'activity_line') => {
  const primaryKey = tableName === 'workflow_activity' ? 'workflow_activity_id' : 'work_order_timesheet_id';
  const primaryKeyValue = item[primaryKey];

  if (!primaryKeyValue) return;

  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      if (tableName === 'activity_line') {
        // activity_line: no is_started_workflow field
        tx.executeSql(
          `
          INSERT INTO activity_line (
            work_order_timesheet_id,
            assignment_id,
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
            uuid_id,
            is_departed
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(work_order_timesheet_id)
          DO UPDATE SET
            assignment_id         = excluded.assignment_id,
            work_order_id         = excluded.work_order_id,
            sponsor_id            = excluded.sponsor_id,
            start_time            = excluded.start_time,
            end_time              = excluded.end_time,
            created_date          = excluded.created_date,
            manual_start_time     = excluded.manual_start_time,
            manual_end_time       = excluded.manual_end_time,
            status                = excluded.status,
            technician_code       = excluded.technician_code,
            reference_id          = excluded.reference_id,
            reference_type        = excluded.reference_type,
            uuid_id               = excluded.uuid_id,
            is_departed           = excluded.is_departed
          `,
          [
            item.work_order_timesheet_id,
            Number(item.assignment_id),
            item.work_order_id,
            item.sponsor_id,
            item.start_time,
            item.end_time,
            item.created_date,
            item.manual_start_time ?? null,
            item.manual_end_time ?? null,
            item.status || item.timesheet_status,
            item.technician_code,
            item.reference_id,
            item.reference_type,
            item.uuid_id,
            String(item.is_departed ?? '0'),
          ],
          (_, result) => {
            resolve(result.rowsAffected);
          },
          (_, error) => {
            reject(error);
            return false;
          }
        );
      } else if (tableName === 'workflow_activity') {
        // workflow_activity: includes is_started_workflow
        tx.executeSql(
          `
          INSERT INTO workflow_activity (
            workflow_activity_id,
            work_order_workflow_id,
            work_order_id,
            sponsor_id,
            start_time,
            end_time,
            total_time,
            assignment_id,
            work_order_timesheet_id,
            is_started_workflow,
            activity_id,
            technician_code
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(workflow_activity_id)
          DO UPDATE SET
            work_order_workflow_id    = excluded.work_order_workflow_id,
            work_order_id             = excluded.work_order_id,
            sponsor_id                = excluded.sponsor_id,
            start_time                = excluded.start_time,
            end_time                  = excluded.end_time,
            total_time                = excluded.total_time,
            assignment_id             = excluded.assignment_id,
            work_order_timesheet_id   = excluded.work_order_timesheet_id,
            is_started_workflow       = excluded.is_started_workflow,
            activity_id               = excluded.activity_id,
            technician_code           = excluded.technician_code
          `,
          [
            item.workflow_activity_id,
            item.work_order_workflow_id,
            item.work_order_id,
            item.sponsor_id,
            item.start_time,
            item.end_time,
            item.total_time ?? null,
            Number(item.assignment_id),
            item.work_order_timesheet_id,
            item.is_started_workflow ?? 0,
            item.activity_id,
            item.technician_code,
          ],
          (_, result) => {
            resolve(result.rowsAffected);
          },
          (_, error) => {
            reject(error);
            return false;
          }
        );
      }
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
    assignment_id,
    is_departed,
    uuid_id,
  } = data;

  const deactivateOthersQuery = `
    UPDATE activity
    SET is_started_workflow = 0
    WHERE reference_id != ?
  `;

  const upsertQuery = `
    INSERT INTO activity (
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
      assignment_id,
      is_departed,
      uuid_id
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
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
      assignment_id       = excluded.assignment_id,
      is_departed        = excluded.is_departed,
      uuid_id            = excluded.uuid_id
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
    Number(assignment_id),
    is_departed,
    uuid_id,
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


