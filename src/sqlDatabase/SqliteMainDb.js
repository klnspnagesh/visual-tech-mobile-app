import SQLite from 'react-native-sqlite-storage';
import { EventRegister } from 'react-native-event-listeners';

// SQLite.DEBUG(true);

const openDatabase = () => {
  return SQLite.openDatabase({
    name: '9packapp.db',
    location: 'default',
  });
};

const db = openDatabase();

// Bulk inserts spend most of their time on journal fsyncs. WAL plus a relaxed
// sync mode is the bulk of the win here; these must run outside a transaction,
// since journal_mode cannot be changed from within one.
const applyPerformancePragmas = () => {
  const pragmas = [
    'PRAGMA journal_mode = WAL',
    'PRAGMA synchronous = NORMAL',
    'PRAGMA temp_store = MEMORY',
    'PRAGMA cache_size = -8000', // ~8 MB page cache
  ];
  pragmas.forEach(pragma => {
    db.executeSql(pragma, [], null, error => {
      console.error(error, pragma, 'PRAGMA failed');
    });
  });
};

applyPerformancePragmas();

let writeTransactionCount = 0;
let isWriting = false;
let writeStartTime = null;
let writeEndTimeout = null;

const MIN_VISIBLE_DURATION = 5000; // ms

export const getIsWriting = () => isWriting;

const WRITE_OPS = ['INSERT'];

const isWriteStatement = (sql) => {
  const trimmedSql = sql.trim().toUpperCase();
  return WRITE_OPS.some(op => trimmedSql.startsWith(op));
};

const emitWriteState = (value) => {
  if (isWriting !== value) {
    isWriting = value;
    EventRegister.emit('write-status-change', isWriting);
  }
};

const updateIsWriting = () => {
  if (writeTransactionCount > 0) {
    // Cancel any pending timeout to hide loader
    if (writeEndTimeout) {
      clearTimeout(writeEndTimeout);
      writeEndTimeout = null;
    }

    if (!isWriting) {
      writeStartTime = Date.now();
      emitWriteState(true);
    }

  } else {
    // No active writes — calculate remaining visible time
    const now = Date.now();
    const elapsed = now - (writeStartTime || now);
    const remaining = Math.max(MIN_VISIBLE_DURATION - elapsed, 0);

    if (writeEndTimeout) clearTimeout(writeEndTimeout);

    writeEndTimeout = setTimeout(() => {
      // Double-check: still no new writes came in
      if (writeTransactionCount === 0) {
        emitWriteState(false);
        writeStartTime = null;
        writeEndTimeout = null;
      } else {
      }
    }, remaining);
  }
};

const originalTransaction = db.transaction.bind(db);

db.transaction = (userCallback, errorCallback, successCallback) => {
  let thisTxHasWrite = false;

  const wrappedCallback = (tx) => {
    const originalExecuteSql = tx.executeSql.bind(tx);

    tx.executeSql = (sql, params = [], onSuccess, onError) => {
      if (!thisTxHasWrite && isWriteStatement(sql)) {
        thisTxHasWrite = true;
        writeTransactionCount++;
        updateIsWriting();
      }

      return originalExecuteSql(
        sql,
        params,
        (...args) => onSuccess?.(...args),
        (...args) => onError?.(...args)
      );
    };

    userCallback(tx);
  };

  return originalTransaction(
    wrappedCallback,
    (err) => {
      if (thisTxHasWrite) {
        writeTransactionCount = Math.max(0, writeTransactionCount - 1);
        updateIsWriting();
      }
      errorCallback?.(err);
    },
    () => {
      if (thisTxHasWrite) {
        writeTransactionCount = Math.max(0, writeTransactionCount - 1);
        updateIsWriting();
      }
      successCallback?.();
    }
  );
};

export default db;
