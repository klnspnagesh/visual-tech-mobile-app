import db from '../SqliteMainDb';
import insertOrReplaceBulkObjects, {WritePriority} from '../DownloadWoData';
import {useLoginDetailsStore} from '../../store/globalStore';
import Strings from '../../utils/Strings';

// GetTechData sends the technician's tasks as the `task` table, and login /
// refresh write it with the rest of the payload (insertOrReplaceBulkObjects).
// Created here as well, like parts, until the server schema
// (fetchMobileSchemaAsync) carries it; columns follow the GetTechData row.
export const ensureTaskTable = () =>
  new Promise(resolve => {
    db.transaction(tx => {
      tx.executeSql(
        `CREATE TABLE IF NOT EXISTS task(
          task_id INTEGER,
          uuid_id VARCHAR(50),
          sponsor_id INTEGER,
          transaction_id VARCHAR(50),
          interface_number VARCHAR(50),
          reference_type VARCHAR(50),
          reference_id VARCHAR(50),
          schedule_type_code VARCHAR(50),
          technician_code VARCHAR(50),
          status VARCHAR(50),
          note TEXT,
          ettc REAL,
          scheduled VARCHAR(30),
          scheduled_time VARCHAR(30),
          time_slot VARCHAR(50),
          address TEXT,
          city VARCHAR(100),
          state VARCHAR(100),
          zip VARCHAR(20),
          country VARCHAR(100),
          location VARCHAR(100),
          received BOOLEAN,
          arrived BOOLEAN,
          departed BOOLEAN,
          traveling_at VARCHAR(30),
          started_at VARCHAR(30),
          done_at VARCHAR(30),
          created_by VARCHAR(50),
          created_date VARCHAR(30),
          modified_by VARCHAR(50),
          modified_date VARCHAR(30),
          PRIMARY KEY (task_id)
        )`,
        [],
        () => resolve(),
        (_tx, error) => {
          console.error('task ensure-table error:', error);
          resolve();
        },
      );
    });
  });

ensureTaskTable();

const sponsorId = () => useLoginDetailsStore.getState()?.[Strings.SPONSOR] || 0;

/** Insert or replace task rows (e.g. one just created from Create Task). */
export const upsertTasks = rows =>
  insertOrReplaceBulkObjects({tableName: 'task', objects: rows}, {priority: WritePriority.HIGH});

/**
 * The signed-in sponsor's tasks, earliest scheduled first (unscheduled last).
 * status_color: the colour the `status` table gives the task's status, as the
 * work order card's badge uses (getStatusData).
 */
export const fetchTasks = () =>
  new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT task.*,
            (SELECT color FROM status WHERE status.status = task.status LIMIT 1) AS status_color
          FROM task WHERE sponsor_id = ?
          ORDER BY scheduled IS NULL OR scheduled = '', scheduled, scheduled_time, task_id`,
        [sponsorId()],
        (_tx, result) => {
          const rows = [];
          for (let i = 0; i < result.rows.length; i++) {
            rows.push(result.rows.item(i));
          }
          resolve(rows);
        },
        (_tx, error) => {
          reject(error);
          return false;
        },
      );
    });
  });
