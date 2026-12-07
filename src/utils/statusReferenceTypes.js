import {useEffect, useState} from 'react';
import db from '../sqlDatabase/SqliteMainDb';
import Strings from './Strings';
import {useLoginDetailsStore} from '../store/globalStore';

// What a `status` row can be used for. A row's `reference_type` holds one or more of these
// (stored as JSON text, e.g. "[100]" or "[100,200]"); a row with [100,200] is offered for
// both work orders and estimates.
export const STATUS_REFERENCE_TYPES = Object.freeze({
  WORK_ORDER: 100,
  ESTIMATE: 200,
  LINE_ITEM: 30,
});

/** reference_type as a number array; null when the row has none. */
export const parseStatusReferenceTypes = raw => {
  if (raw == null || raw === '') {
    return null;
  }
  let value = raw;
  if (typeof value === 'string') {
    try {
      value = JSON.parse(value);
    } catch {
      value = value.replace(/[[\]\s]/g, '').split(',');
    }
  }
  const list = (Array.isArray(value) ? value : [value])
    .map(Number)
    .filter(Number.isFinite);
  return list.length > 0 ? list : null;
};

export const statusHasReferenceType = (row, referenceType) =>
  parseStatusReferenceTypes(row?.reference_type)?.includes(referenceType) ?? false;

/**
 * The status rows usable for referenceType. `keep(row)` keeps a row regardless (e.g. the
 * record's own current status on edit, so the form still shows and saves it).
 *
 * If no row carries reference_type at all, the status table predates the column (not re-synced
 * yet): return every row, as before, rather than an empty list that would block create/edit.
 */
export const filterStatusesByReferenceType = (rows, referenceType, keep) => {
  const list = rows ?? [];
  const typed = list.some(row => parseStatusReferenceTypes(row?.reference_type) !== null);
  if (!typed) {
    return list;
  }
  return list.filter(row => statusHasReferenceType(row, referenceType) || Boolean(keep?.(row)));
};

// Departure statuses: the `status` rows whose status_type is 'D' (set per sponsor in VT, synced with the
// rest of the status table). Rows with a NULL or any other status_type are not offered on Departure.
// Read from the local table, so the Departure list needs no API call and works offline.
export const DEPARTURE_STATUS_TYPE = 'D';

export const isDepartureStatusRow = row =>
  String(row?.status_type ?? '').toUpperCase().trim() === DEPARTURE_STATUS_TYPE;

/** The Departure rows of `rows` (status table rows), in the order given. */
export const filterDepartureStatuses = rows => (rows ?? []).filter(isDepartureStatusRow);

/** SQL + params: one row when `status` is a Departure status of the logged-in sponsor. */
export const departureStatusLookup = status => ({
  sql: `SELECT 1 FROM status
        WHERE sponsor_id = ? AND UPPER(TRIM(status)) = ? AND UPPER(TRIM(status_type)) = ?
        LIMIT 1`,
  params: [
    useLoginDetailsStore.getState()?.[Strings.SPONSOR],
    String(status ?? '').toUpperCase().trim(),
    DEPARTURE_STATUS_TYPE,
  ],
});

/** Whether `status` (a code such as COMPL) is a Departure status in the local status table. */
export const isDepartureStatusInDb = status =>
  new Promise(resolve => {
    if (!String(status ?? '').trim()) {
      resolve(false);
      return;
    }
    const {sql, params} = departureStatusLookup(status);
    db.transaction(tx => {
      tx.executeSql(
        sql,
        params,
        (_tx, results) => resolve(results.rows.length > 0),
        // No status_type column yet (table not re-synced): nothing is Departure.
        () => {
          resolve(false);
          return false;
        },
      );
    });
  });

/** Whether any status row of the logged-in sponsor has referenceType. */
export const hasStatusForReferenceType = referenceType =>
  new Promise(resolve => {
    const sponsorId = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
    db.transaction(tx => {
      tx.executeSql(
        'SELECT reference_type FROM status WHERE sponsor_id = ?',
        [sponsorId],
        (_tx, results) => {
          for (let i = 0; i < results.rows.length; i++) {
            if (statusHasReferenceType(results.rows.item(i), referenceType)) {
              resolve(true);
              return;
            }
          }
          resolve(false);
        },
        // No reference_type column yet (table not re-synced): nothing is typed.
        () => {
          resolve(false);
          return false;
        },
      );
    });
  });

// Cards render one per line, so share one lookup per type across them. Re-read after
// CACHE_MS so a status sync shows up without restarting the app.
const CACHE_MS = 30 * 1000;
const lookupCache = new Map();

const getCachedHasStatus = referenceType => {
  const cached = lookupCache.get(referenceType);
  if (cached && Date.now() - cached.at < CACHE_MS) {
    return cached.promise;
  }
  const promise = hasStatusForReferenceType(referenceType);
  lookupCache.set(referenceType, {promise, at: Date.now()});
  return promise;
};

/** Hook form of hasStatusForReferenceType; false until the lookup resolves. */
export const useHasStatusForReferenceType = referenceType => {
  const [hasStatus, setHasStatus] = useState(
    () => lookupCache.get(referenceType)?.value ?? false,
  );
  useEffect(() => {
    let isActive = true;
    getCachedHasStatus(referenceType).then(value => {
      const cached = lookupCache.get(referenceType);
      if (cached) {
        cached.value = value;
      }
      if (isActive) {
        setHasStatus(value);
      }
    });
    return () => {
      isActive = false;
    };
  }, [referenceType]);
  return hasStatus;
};
