import db from '../sqlDatabase/SqliteMainDb';
import { tableName } from '../utils/constants';
import { MathTruncStringHandler } from '../components/MathTruncHandler';

export const PARENT_NOT_SYNCED = 'PARENT_NOT_SYNCED';

const ENTITY_TABLES = [
  { table: 'work_order', idColumn: 'work_order_id', txTable: tableName.work_order },
  { table: 'work_order_workflow', idColumn: 'work_order_workflow_id', txTable: tableName.work_order_workflow },
  { table: 'work_order_workflow_step', idColumn: 'work_order_workflow_step_id', parentColumn: 'work_order_workflow_id' },
  { table: 'equipment', idColumn: 'equipment_id', txTable: tableName.equipment },
  { table: 'contact', idColumn: 'contact_id', txTable: tableName.contact },
  { table: 'note', idColumn: 'note_id', txTable: tableName.Notes },
  { table: 'tag', idColumn: 'tag_id', txTable: tableName.tags },
  { table: 'recent_view', idColumn: 'recent_view_id', txTable: tableName.memory_board_note },
];

const TOKEN_PATTERN = /[0-9A-Za-z]{20,40}/g;
const OWN_UUID_KEY = /^(uuid|uuid_id|uuid_uuid|client_id|local_id)$/i;
// Offline ids are 20-40 chars; longer strings are payloads such as base64
// images, where every alphanumeric run would otherwise be looked up in SQLite.
const MAX_ID_HOST_LENGTH = 1000;

const isOfflineToken = token => /[A-Za-z]/.test(token) && /\d/.test(token);

const BLOB_MIN_LENGTH = 1000;
const isBinaryBlob = value =>
  value.length >= BLOB_MIN_LENGTH &&
  (/^data:[^,]{0,100};base64,/.test(value) || /^[A-Za-z0-9+/=\r\n]+$/.test(value));

const queryFirst = (sql, params) =>
  new Promise(resolve => {
    db.transaction(tx => {
      tx.executeSql(
        sql,
        params,
        (_, result) => resolve(result.rows.length ? result.rows.item(0) : null),
        () => {
          resolve(null);
          return false;
        },
      );
    });
  });

const toServerId = value =>
  value !== null && value !== undefined && /^\d+(\.0+)?$/.test(String(value))
    ? String(MathTruncStringHandler(String(value)))
    : null;

const serverIdCache = new Map();

const lookupServerId = async token => {
  if (serverIdCache.has(token)) {
    return serverIdCache.get(token);
  }
  const serverId = await lookupServerIdFromDb(token);
  if (serverId) {
    serverIdCache.set(token, serverId);
  }
  return serverId;
};

const lookupServerIdFromDb = async token => {
  const synced = await queryFirst(
    'SELECT server_id FROM Transactions WHERE client_id = ? AND server_sync = 1 AND server_id IS NOT NULL ORDER BY transaction_id ASC LIMIT 1',
    [token],
  );
  const syncedId = toServerId(synced?.server_id);
  if (syncedId) {
    return syncedId;
  }
  for (const { table, idColumn } of ENTITY_TABLES) {
    const row = await queryFirst(
      `SELECT ${idColumn} AS id FROM ${table} WHERE uuid_id = ? AND CAST(${idColumn} AS TEXT) != uuid_id LIMIT 1`,
      [token],
    );
    const rowId = toServerId(row?.id);
    if (rowId) {
      return rowId;
    }
  }
  return null;
};

const hasPendingParent = async (token, transactionId, depth = 0) => {
  if (depth > 2) return false;
  const pendingByClient = await queryFirst(
    'SELECT 1 AS found FROM Transactions WHERE server_sync = 0 AND transaction_id < ? AND client_id = ? LIMIT 1',
    [transactionId, token],
  );
  if (pendingByClient) return true;

  for (const { table, idColumn, txTable, parentColumn } of ENTITY_TABLES) {
    const localRow = await queryFirst(
      `SELECT ${parentColumn ? `${parentColumn} AS parent` : '1 AS found'} FROM ${table} WHERE ${idColumn} = ? LIMIT 1`,
      [token],
    );
    if (!localRow) continue;
    if (parentColumn) {
      if (localRow.parent && isOfflineToken(String(localRow.parent))) {
        if (await hasPendingParent(String(localRow.parent), transactionId, depth + 1)) return true;
      }
      continue;
    }
    const like = `%${token}%`;
    const pendingAdd = await queryFirst(
      "SELECT 1 AS found FROM Transactions WHERE server_sync = 0 AND transaction_id < ? AND table_name = ? AND transaction_type = 'Add' AND (transaction_data LIKE ? OR request_uri LIKE ?) LIMIT 1",
      [transactionId, txTable, like, like],
    );
    if (pendingAdd) return true;
  }
  return false;
};

const collectFromString = (value, tokens) => {
  const text = String(value);
  if (isBinaryBlob(text)) return;
  (text.match(TOKEN_PATTERN) || []).forEach(token => {
    if (isOfflineToken(token)) tokens.add(token);
  });
};

const collectFromValue = (value, tokens) => {
  if (Array.isArray(value)) {
    value.forEach(item => collectFromValue(item, tokens));
  } else if (value && typeof value === 'object') {
    Object.entries(value).forEach(([key, item]) => {
      if (!OWN_UUID_KEY.test(key)) collectFromValue(item, tokens);
    });
  } else if (typeof value === 'string' && value.length <= MAX_ID_HOST_LENGTH) {
    collectFromString(value, tokens);
  }
};

const replaceInString = (value, idMap) =>
  String(value).replace(TOKEN_PATTERN, token => idMap.get(token) ?? token);

const replaceInValue = (value, idMap) => {
  if (Array.isArray(value)) {
    return value.map(item => replaceInValue(item, idMap));
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        key,
        OWN_UUID_KEY.test(key) ? item : replaceInValue(item, idMap),
      ]),
    );
  }
  if (typeof value === 'string' && value.length <= MAX_ID_HOST_LENGTH) {
    return replaceInString(value, idMap);
  }
  return value;
};

const splitUrl = url => {
  const [path, query = ''] = String(url || '').split('?');
  const params = query ? query.split('&').map(pair => pair.split('=')) : [];
  return { path, params };
};

const joinUrl = (path, params) =>
  params.length ? `${path}?${params.map(pair => pair.join('=')).join('&')}` : path;

const collectFromUrl = (url, tokens) => {
  const { path, params } = splitUrl(url);
  collectFromString(path.replace(/^https?:\/\/[^/]+/, ''), tokens);
  params.forEach(([key, value]) => {
    if (!OWN_UUID_KEY.test(key) && value !== undefined) collectFromString(value, tokens);
  });
};

const replaceInUrl = (url, idMap) => {
  if (!url) return url;
  const { path, params } = splitUrl(url);
  const origin = (path.match(/^https?:\/\/[^/]+/) || [''])[0];
  const newPath = origin + replaceInString(path.slice(origin.length), idMap);
  const newParams = params.map(([key, value]) =>
    OWN_UUID_KEY.test(key) || value === undefined ? [key, value] : [key, replaceInString(value, idMap)],
  );
  return joinUrl(newPath, newParams);
};

export const resolveOfflineIds = async (transaction, body) => {
  const tokens = new Set();
  collectFromUrl(transaction?.request_uri, tokens);

  let parsedBody;
  let bodyIsJson = false;
  if (typeof body === 'string') {
    try {
      parsedBody = JSON.parse(body);
      bodyIsJson = true;
      collectFromValue(parsedBody, tokens);
    } catch {
      collectFromString(body, tokens);
    }
  }

  const idMap = new Map();
  const unresolved = [];
  for (const token of tokens) {
    const serverId = await lookupServerId(token);
    if (serverId) {
      idMap.set(token, serverId);
    } else {
      unresolved.push(token);
    }
  }

  for (const token of unresolved) {
    if (await hasPendingParent(token, transaction?.transaction_id)) {
      return { held: true, heldOn: token, url: transaction?.request_uri, body, replaced: [] };
    }
  }

  if (!idMap.size) {
    return { held: false, url: transaction?.request_uri, body, replaced: [] };
  }

  let newBody = body;
  if (bodyIsJson) {
    newBody = JSON.stringify(replaceInValue(parsedBody, idMap));
  } else if (typeof body === 'string') {
    newBody = replaceInString(body, idMap);
  }

  return {
    held: false,
    url: replaceInUrl(transaction?.request_uri, idMap),
    body: newBody,
    replaced: Array.from(idMap.entries()),
  };
};
