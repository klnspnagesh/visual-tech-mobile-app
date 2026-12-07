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

// Caught: where there is no database (Jest's mock) this would reject unhandled
// for every module that imports this one.
ensureTaskTable().catch(() => {});

// Create Task's dropdown lists (schedule types, landmark addresses), saved at
// login / passcode unlock so the screen works offline. Kept as the API's JSON
// rows: the landmark rows don't have one fixed set of keys.
export const TASK_LOOKUP = {
  SCHEDULE_TYPES: 'schedule_types',
  LANDMARK_ADDRESSES: 'landmark_addresses',
};

export const ensureTaskLookupTable = () =>
  new Promise(resolve => {
    db.transaction(tx => {
      tx.executeSql(
        `CREATE TABLE IF NOT EXISTS task_lookup(
          sponsor_id INTEGER,
          lookup_type VARCHAR(50),
          data TEXT,
          modified_date VARCHAR(30),
          PRIMARY KEY (sponsor_id, lookup_type)
        )`,
        [],
        () => resolve(),
        (_tx, error) => {
          console.error('task_lookup ensure-table error:', error);
          resolve();
        },
      );
    });
  });

ensureTaskLookupTable().catch(() => {});

const sponsorId = () => useLoginDetailsStore.getState()?.[Strings.SPONSOR] || 0;

/** Replace one saved dropdown list for the signed-in sponsor. */
export const saveTaskLookup = (lookupType, rows) =>
  new Promise((resolve, reject) => {
    if (!Array.isArray(rows)) {
      resolve();
      return;
    }
    db.transaction(tx => {
      tx.executeSql(
        'INSERT OR REPLACE INTO task_lookup (sponsor_id, lookup_type, data, modified_date) VALUES (?,?,?,?)',
        [sponsorId(), lookupType, JSON.stringify(rows), new Date().toISOString()],
        () => resolve(),
        (_tx, error) => {
          reject(error);
          return false;
        },
      );
    });
  });

/** One saved dropdown list for the signed-in sponsor; [] when none is saved. */
export const getTaskLookup = lookupType =>
  new Promise(resolve => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT data FROM task_lookup WHERE sponsor_id = ? AND lookup_type = ? LIMIT 1',
        [sponsorId(), lookupType],
        (_tx, result) => {
          try {
            const rows = result.rows.length ? JSON.parse(result.rows.item(0).data) : [];
            resolve(Array.isArray(rows) ? rows : []);
          } catch (error) {
            resolve([]);
          }
        },
        (_tx, error) => {
          console.error('task_lookup read error:', error);
          resolve([]);
          return false;
        },
      );
    });
  });

/** Insert or replace task rows (e.g. one just created from Create Task). */
export const upsertTasks = rows =>
  insertOrReplaceBulkObjects({tableName: 'task', objects: rows}, {priority: WritePriority.HIGH});

// A task created offline has no server task_id yet. task_id is the table's
// INTEGER primary key (SQLite's rowid), so it can't hold the offline uuid:
// the row gets a negative placeholder id and keeps the uuid in uuid_id.
export const newOfflineTaskId = () => -Date.now();
export const isOfflineTask = task => Number(task?.task_id) < 0;

/** Removes the placeholder row of a task created offline, once it has synced. */
export const deleteOfflineTask = clientUuid =>
  new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'DELETE FROM task WHERE uuid_id = ? AND task_id < 0',
        [clientUuid],
        () => resolve(),
        (_tx, error) => {
          reject(error);
          return false;
        },
      );
    });
  });

/**
 * The interface number of a work order picked by work_order_id or, for one
 * created offline, by its uuid; '' when there is none.
 */
export const getWorkOrderInterfaceNumber = workOrderId =>
  new Promise(resolve => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT interface_number FROM work_order WHERE uuid_id = ? OR work_order_id = ? LIMIT 1',
        [String(workOrderId), workOrderId],
        (_tx, result) => resolve(result.rows.length ? result.rows.item(0)?.interface_number ?? '' : ''),
        () => {
          resolve('');
          return false;
        },
      );
    });
  });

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
