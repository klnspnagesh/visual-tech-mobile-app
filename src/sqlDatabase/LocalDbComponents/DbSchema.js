import db, { ensurePerformanceIndexes } from '../SqliteMainDb';
import DeviceInfo from 'react-native-device-info';
import { fetchMobileSchemaAsync } from '../../services/AuthService';
import { clearAllTableData } from './ClearAllData';
import { saveUserInLocalStorageAsync, getUserFromStorageAsync } from '../../services/LocalStorage';
import { useGlobalSessionStore } from '../../store/globalStore';

const APP_VERSION_KEY = 'APP_VERSION';
const SCHEMA_VERSION_KEY = 'SCHEMA_VERSION';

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

// Login always re-authenticates and re-downloads everything anyway, so there's
// nothing to gain from comparing schemas here. Just apply whatever the server
// currently says, and record the app version as the baseline that
// checkAndApplySchemaUpdate() below compares against later.
export const applyFreshSchema = async () => {
  const schema = await fetchMobileSchemaAsync();
  await createLocalTables(schema.transactionqueries, schema.maintenancequeries);
  // Tables only exist from here on for a fresh install, so this is the first
  // point the index statements in SqliteMainDb.js can succeed.
  await ensurePerformanceIndexes();
  await saveUserInLocalStorageAsync(schema.version, SCHEMA_VERSION_KEY);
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

// Runs on every app launch for a session that's already logged in (passcode
// gate, not a fresh login) — a device can stay signed in across app updates
// for weeks without ever hitting the login screen again.
//
// Cheap local check first: has the app itself changed since we last checked?
// Only if it has do we call the server at all, and only if the local table
// structure actually differs from what the server defines do we wipe and
// rebuild the local tables.
export const checkAndApplySchemaUpdate = async () => {
  const currentAppVersion = DeviceInfo.getVersion();
  const storedAppVersion = await getUserFromStorageAsync(APP_VERSION_KEY);

  if (storedAppVersion === currentAppVersion) {
    return; // app hasn't changed since we last checked — nothing to do
  }

  const schema = await fetchMobileSchemaAsync();
  const changed = await hasSchemaChanged(schema.transactionqueries, schema.maintenancequeries);

  if (changed) {
    await clearAllTableData();
    await createLocalTables(schema.transactionqueries, schema.maintenancequeries);
    // A passcode-unlock resume only does a partial data refresh — after a real
    // schema change the user needs the full login flow to properly resync
    // everything, not land back on the passcode screen over emptied tables.
    useGlobalSessionStore.getState().requireFreshLogin();
  }

  await saveUserInLocalStorageAsync(schema.version, SCHEMA_VERSION_KEY);
  await saveUserInLocalStorageAsync(currentAppVersion, APP_VERSION_KEY);
};
