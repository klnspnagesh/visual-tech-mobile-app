import db, { ensurePerformanceIndexes } from '../SqliteMainDb';
import DeviceInfo from 'react-native-device-info';
import { fetchMobileSchemaAsync } from '../../services/AuthService';
import { saveUserInLocalStorageAsync, getUserFromStorageAsync } from '../../services/LocalStorage';
import { ensureAiAliasTable } from './DbAiAlias';
import { ensureDataplateOcrHistoryTable } from './DbDataplateOcrHistory';
import { ensurePartsTable } from './DbParts';
import { ensureRegistryCartTable, ensureRegistryCartSnapshotTable } from './DbRegistryCart';

const DEVICE_OWNED_TABLES = [
  ['ai_alias', ensureAiAliasTable],
  ['dataplate_ocr_history', ensureDataplateOcrHistoryTable],
  ['parts', ensurePartsTable],
  ['registry_cart', ensureRegistryCartTable],
  ['registry_cart_snapshot', ensureRegistryCartSnapshotTable],
];

const APP_VERSION_KEY = 'APP_VERSION';

export const createLocalTables = (transactionqueries, maintenancequeries) =>
  new Promise((resolve, reject) => {
    db.transaction(tx => {
      const executeQuery = query =>
        new Promise((resolveQuery, rejectQuery) => {
          tx.executeSql(
            query,
            [],
            (_, resultSet) => resolveQuery(resultSet),
            (_, error) => rejectQuery(error),
          );
        });

      const queryPromises = [
        ...maintenancequeries.map(executeQuery),
        ...transactionqueries.map(executeQuery),
      ];
      Promise.all(queryPromises).then(resolve).catch(reject);
    });
  });

const dropLocalTables = tableNames =>
  new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tableNames.forEach(tableName => tx.executeSql(`DROP TABLE IF EXISTS ${tableName}`));
      },
      reject,
      resolve,
    );
  });

// Login always re-authenticates and re-downloads everything anyway (logout()
// has already emptied every table), so there's nothing to gain from comparing
// schemas here. Every server-defined table is dropped and recreated: the
// statements are all CREATE TABLE IF NOT EXISTS, which never alters a table
// that already exists, so without the drop an added/changed column would never
// reach a device that already has the table. Also records the app version as
// the baseline that checkAndApplySchemaUpdate() below compares against later.
export const applyFreshSchema = async () => {
  const schema = await fetchMobileSchemaAsync();
  const tableNames = [...schema.maintenancequeries, ...schema.transactionqueries]
    .map(parseCreateTableColumns)
    .filter(Boolean)
    .map(t => t.tableName);

  await dropLocalTables(tableNames);
  await createLocalTables(schema.transactionqueries, schema.maintenancequeries);
  const serverTables = new Set(tableNames.map(name => name.toLowerCase()));
  await Promise.all(
    DEVICE_OWNED_TABLES
      .filter(([tableName]) => !serverTables.has(tableName))
      .map(([, ensureTable]) => ensureTable()),
  );
  // Tables (and so their indexes) only exist from here on — on a fresh install,
  // and after the drop above — so this is the first point the index statements
  // in SqliteMainDb.js can succeed.
  await ensurePerformanceIndexes();
  await saveUserInLocalStorageAsync(DeviceInfo.getVersion(), APP_VERSION_KEY);
};

// Pulls {tableName, columns} out of a single "CREATE TABLE IF NOT EXISTS
// name(col type ..., col type ..., PRIMARY KEY (...))" statement. Tailored to
// the specific, simple SQL dialect this backend actually sends (seen in the
// /MobileSchema/Scripts sample: no quoted identifiers, no subqueries, table
// constraints only ever appear as PRIMARY KEY/FOREIGN KEY/UNIQUE/CHECK) —
// not a general-purpose SQL parser.
const CONSTRAINT_KEYWORDS = /^(PRIMARY\s+KEY|FOREIGN\s+KEY|UNIQUE|CHECK|CONSTRAINT)\b/i;

const parseCreateTableColumns = sql => {
  const nameMatch = sql.match(/CREATE TABLE\s+(?:IF NOT EXISTS\s+)?([a-zA-Z0-9_]+)\s*\(/i);
  if (!nameMatch) return null;

  const openParenIndex = nameMatch.index + nameMatch[0].length - 1;
  let depth = 0;
  let closeParenIndex = -1;
  for (let i = openParenIndex; i < sql.length; i++) {
    if (sql[i] === '(') depth++;
    else if (sql[i] === ')') {
      depth--;
      if (depth === 0) {
        closeParenIndex = i;
        break;
      }
    }
  }
  if (closeParenIndex === -1) return null;

  const body = sql.slice(openParenIndex + 1, closeParenIndex);

  // Split on top-level commas only — a comma inside "VARCHAR (200)" or
  // "PRIMARY KEY (a, b)" must not split the definition it belongs to.
  const parts = [];
  let current = '';
  let nestedDepth = 0;
  for (const char of body) {
    if (char === '(') nestedDepth++;
    else if (char === ')') nestedDepth--;
    if (char === ',' && nestedDepth === 0) {
      parts.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  if (current.trim()) parts.push(current);

  const columns = [];
  for (const part of parts) {
    const trimmed = part.trim();
    if (!trimmed || CONSTRAINT_KEYWORDS.test(trimmed)) continue; // table-level constraint, not a column
    const colNameMatch = trimmed.match(/^([a-zA-Z0-9_]+)/);
    if (colNameMatch) columns.push(colNameMatch[1].toLowerCase());
  }

  return { tableName: nameMatch[1], columns };
};

// PRAGMA table_info returns zero rows both when a table has no columns
// (impossible in practice) and when it doesn't exist at all - either way,
// zero rows means "nothing to compare against", handled by the caller.
const getAllLocalTableColumns = tableNames =>
  new Promise((resolve, reject) => {
    db.transaction(tx => {
      const queries = tableNames.map(
        tableName =>
          new Promise((resolveQuery, rejectQuery) => {
            tx.executeSql(
              `PRAGMA table_info(${tableName})`,
              [],
              (_, resultSet) => {
                const columns = [];
                for (let i = 0; i < resultSet.rows.length; i++) {
                  columns.push(resultSet.rows.item(i).name.toLowerCase());
                }
                resolveQuery({ tableName, columns });
              },
              (_, error) => {
                rejectQuery(error);
                return false;
              },
            );
          }),
      );
      Promise.all(queries).then(resolve).catch(reject);
    });
  });

const sameColumns = (localColumns, apiColumns) =>
  localColumns.length === apiColumns.length &&
  apiColumns.every(col => localColumns.includes(col));

// Compares each table's real local structure (not a version label) against
// what the API's CREATE TABLE statements define, so a schema change is only
// detected when a table's actual columns changed - regardless of whether the
// backend remembered to bump its own `version` field.
const hasSchemaChanged = async (transactionqueries, maintenancequeries) => {
  const parsedTables = [...maintenancequeries, ...transactionqueries]
    .map(parseCreateTableColumns)
    .filter(Boolean);

  const localResults = await getAllLocalTableColumns(parsedTables.map(t => t.tableName));
  const localColumnsByTable = new Map(localResults.map(r => [r.tableName, r.columns]));

  for (const { tableName, columns: apiColumns } of parsedTables) {
    const localColumns = localColumnsByTable.get(tableName) ?? [];
    if (localColumns.length === 0) continue; // table doesn't exist locally yet - not a change, just new
    if (!sameColumns(localColumns, apiColumns)) return true;
  }
  return false;
};

// Offline edits queued in Transactions that haven't reached the server yet.
// Sending the user to Login wipes every table, so these would be lost.
export const getPendingTransactionCount = () =>
  new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT COUNT(*) AS count FROM Transactions WHERE server_sync = 0',
        [],
        (_, resultSet) => resolve(resultSet.rows.item(0).count),
        (_, error) => {
          reject(error);
          return false;
        },
      );
    });
  });

export const SCHEMA_UPDATE_RESULT = {
  NONE: 'none',
  SCHEMA_CHANGED: 'schema-changed',
  REFRESH_DATA: 'refresh-data',
};

export const isAppVersionChanged = async () =>
  (await getUserFromStorageAsync(APP_VERSION_KEY)) !== DeviceInfo.getVersion();

export const markAppVersionCurrent = () =>
  saveUserInLocalStorageAsync(DeviceInfo.getVersion(), APP_VERSION_KEY);

// Runs on every app launch for a session that's already logged in (passcode
// gate, not a fresh login) — a device can stay signed in across app updates
// for weeks without ever hitting the login screen again.
//
// Cheap local check first: has the app itself changed since we last checked?
// Only if it has do we call the server at all. Nothing is wiped here.
export const checkAndApplySchemaUpdate = async () => {
  if (!(await isAppVersionChanged())) {
    return SCHEMA_UPDATE_RESULT.NONE; // app hasn't changed since we last checked — nothing to do
  }

  const schema = await fetchMobileSchemaAsync();
  const changed = await hasSchemaChanged(schema.transactionqueries, schema.maintenancequeries);

  if (changed) {
    // Unsynced offline work would be wiped by the table rebuild. Leave the version
    // baseline unsaved so this check runs again on the next launch, by which
    // time the queue has had a chance to sync.
    if ((await getPendingTransactionCount()) > 0) return SCHEMA_UPDATE_RESULT.NONE;

    return SCHEMA_UPDATE_RESULT.SCHEMA_CHANGED;
  }

  // No existing table changed, but the server may have added whole new tables
  // (hasSchemaChanged skips tables that don't exist locally). IF NOT EXISTS
  // leaves every existing table untouched.
  await createLocalTables(schema.transactionqueries, schema.maintenancequeries);
  return SCHEMA_UPDATE_RESULT.REFRESH_DATA;
};
