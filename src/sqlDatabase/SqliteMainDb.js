import SQLite from './SqliteStorageCompat';
import { EventRegister } from 'react-native-event-listeners';

// Logs EVERY statement (SQL + params) to the JS console. Loading a workflow runs
// ~700 statements, and with a debugger attached each log is serialised and shipped
// over the inspector bridge on the JS thread -- enough on its own to add seconds to
// the Workflows tab. It was also unconditional, so release builds paid for it too.
// Flip to true when you need the query trace back.
const SQL_VERBOSE_LOGGING = false;
SQLite.DEBUG(__DEV__ && SQL_VERBOSE_LOGGING);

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
    // Read pages straight from the memory-mapped file instead of copying each
    // one into SQLite's cache. Address space, not RAM: the OS pages it in.
    'PRAGMA mmap_size = 134217728', // 128 MB
  ];
  pragmas.forEach(pragma => {
    db.executeSql(pragma, [], null, error => {
      console.error(error, pragma, 'PRAGMA failed');
    });
  });
};

applyPerformancePragmas();

// The schema shipped with no indexes at all, so every lookup was a full table scan.
// These cover the hot read paths behind the Workflows tab (getAttachmentByWoId,
// getnotesDetails, getwoworkflowstep, getSpecificWfStepByStepId), each of which runs
// once or more per workflow step.
//
// attachment.id is TEXT while attachment_link.attachment_id is INTEGER, which is why
// the join has to cast. The expression index below is what lets that cast be served
// by an index instead of scanning -- it must match the join expression exactly.
const PERFORMANCE_INDEXES = [
  'CREATE INDEX IF NOT EXISTS idx_attachment_link_ref ON attachment_link(reference_type, reference_id)',
  'CREATE INDEX IF NOT EXISTS idx_attachment_link_attachment ON attachment_link(attachment_id)',
  'CREATE INDEX IF NOT EXISTS idx_attachment_ref ON attachment(reference_type, reference_id)',
  'CREATE INDEX IF NOT EXISTS idx_attachment_id_int ON attachment(CAST(id AS INTEGER))',
  // Serves the text half of getAttachmentByWoId's join (offline UUID ids).
  'CREATE INDEX IF NOT EXISTS idx_attachment_id ON attachment(id)',
  'CREATE INDEX IF NOT EXISTS idx_note_reference_id ON note(reference_id)',
  'CREATE INDEX IF NOT EXISTS idx_wo_wf_step_wo_wf ON work_order_workflow_step(work_order_id, work_order_workflow_id, sponsor_id)',
  'CREATE INDEX IF NOT EXISTS idx_wo_wf_step_wo_sponsor ON work_order_workflow_step(work_order_id, sponsor_id)',
  'CREATE INDEX IF NOT EXISTS idx_wo_workflow_wo ON work_order_workflow(work_order_id, sponsor_id)',
  'CREATE INDEX IF NOT EXISTS idx_transactions_client_sync ON Transactions(client_id, server_sync)',
  'CREATE INDEX IF NOT EXISTS idx_work_order_uuid ON work_order(uuid_id)',
  'CREATE INDEX IF NOT EXISTS idx_wo_workflow_uuid ON work_order_workflow(uuid_id)',
  'CREATE INDEX IF NOT EXISTS idx_wo_wf_step_uuid ON work_order_workflow_step(uuid_id)',
  'CREATE INDEX IF NOT EXISTS idx_equipment_uuid ON equipment(uuid_id)',
  'CREATE INDEX IF NOT EXISTS idx_contact_uuid ON contact(uuid_id)',
  'CREATE INDEX IF NOT EXISTS idx_note_uuid ON note(uuid_id)',
  'CREATE INDEX IF NOT EXISTS idx_tag_uuid ON tag(uuid_id)',
  'CREATE INDEX IF NOT EXISTS idx_recent_view_uuid ON recent_view(uuid_id)',
];

// Safe to call repeatedly: every statement is IF NOT EXISTS. On a fresh install the
// tables don't exist until login creates them, so the statements simply fail and
// applyFreshSchema() (DbSchema.js) calls this again once createLocalTables() has run.
export const ensurePerformanceIndexes = () =>
  Promise.all(
    PERFORMANCE_INDEXES.map(
      sql =>
        new Promise(resolve => {
          db.executeSql(sql, [], () => resolve(true), () => resolve(false));
        }),
    ),
  );

// Without statistics (sqlite_stat1) the query planner guesses which index to
// use, and on joins it can guess wrong. PRAGMA optimize with 0x10002 analyses
// any table whose statistics are missing or stale; analysis_limit keeps that to
// a sample of each index, so it costs milliseconds even on a large database.
// Runs once per launch after the indexes exist; a fresh install has nothing to
// analyse yet and gets its statistics on the next launch.
export const refreshQueryPlannerStats = () =>
  new Promise(resolve => {
    db.executeSql('PRAGMA analysis_limit = 400', [], null, () => resolve(false));
    db.executeSql('PRAGMA optimize = 0x10002', [], () => resolve(true), error => {
      console.warn(error, 'PRAGMA optimize failed');
      resolve(false);
    });
  });

ensurePerformanceIndexes().then(refreshQueryPlannerStats);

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
