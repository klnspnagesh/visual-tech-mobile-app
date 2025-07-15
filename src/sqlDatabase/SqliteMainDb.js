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
    console.log(`[DB] isWriting = ${isWriting}`);
  }
};

const updateIsWriting = () => {
  if (writeTransactionCount > 0) {
    // Cancel any pending timeout to hide loader
    if (writeEndTimeout) {
      clearTimeout(writeEndTimeout);
      writeEndTimeout = null;
      console.log('[DB] New write came in before hiding loader — keeping isWriting=true');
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
        console.log('[DB] No more writes, hiding loader');
      } else {
        console.log('[DB] New write came during wait — not hiding loader');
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
        console.log('[DB] Write started. Count:', writeTransactionCount);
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
        console.log('[DB] Write failed. Count:', writeTransactionCount);
        updateIsWriting();
      }
      errorCallback?.(err);
    },
    () => {
      if (thisTxHasWrite) {
        writeTransactionCount = Math.max(0, writeTransactionCount - 1);
        console.log('[DB] Write completed. Count:', writeTransactionCount);
        updateIsWriting();
      }
      successCallback?.();
    }
  );
};

export default db;
