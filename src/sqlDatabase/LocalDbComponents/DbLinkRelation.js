import db from '../SqliteMainDb';
import { insertOrReplaceCrticalData } from '../DownloadWoData';
import { notesTagsTypes, tableName, transactionType } from '../../utils/constants';
import { MathTruncStringHandler } from '../../components/MathTruncHandler';

// The table comes from the server schema scripts. Rows are a
// /Maintenance/LinkRelation/Bulk response item's `result.data`.
export const saveLinkRelation = async linkRelation => {
  if (linkRelation?.link_relation_id == null) return false;
  const saved = await insertOrReplaceCrticalData(tableName.link_relation, [
    {
      link_relation_id: linkRelation.link_relation_id,
      link_type: linkRelation.link_type,
      source_id: linkRelation.source_id,
      related_id: linkRelation.related_id,
      created_by: linkRelation.created_by ?? null,
    },
  ]);
  if (!saved) {
    console.error(`saveLinkRelation: could not write to "${tableName.link_relation}"`, linkRelation);
  }
  return saved;
};

// Emitted (react-native-event-listeners) after a socket push changed link_relation rows,
// with {sourceIds}; an open Equipment Info for one of those sources reloads its links.
export const LINK_RELATION_UPDATED_EVENT = 'LINK_RELATION_UPDATED';

// Comparable form of an equipment id from any source: iOS stores and the socket may send
// numeric ids as 123.0 / '123.0', so String() alone would not match '123'. Uuids pass through.
export const linkIdKey = value =>
  value === null || value === undefined || value === '' ? null : String(value).replace(/\.0+$/, '');

// A link_relation row pushed over the socket (INSERT, or UPDATE for a replace). Idempotent:
// keyed on link_relation_id, so the device that made the link can receive it again. Also
// drops this device's offline copy of the same link (negative temporary id), which would
// otherwise show twice if the push lands before the queued add's response swaps the id.
export const applySocketLinkRelation = async linkRelation => {
  const saved = await saveLinkRelation(linkRelation);
  if (!saved) return false;
  await new Promise(resolve => {
    db.transaction(tx => {
      tx.executeSql(
        `DELETE FROM ${tableName.link_relation}
          WHERE link_relation_id < 0 AND source_id = ? AND related_id = ? AND link_type = ?`,
        [linkRelation.source_id, linkRelation.related_id, linkRelation.link_type],
        () => resolve(),
        (_tx, error) => {
          console.error('applySocketLinkRelation error:', error);
          resolve();
        },
      );
    });
  });
  return true;
};

// source_id of a local link, or null; read before a socket DELETE, whose payload may
// carry only the link_relation_id.
export const getLinkRelationSourceId = linkRelationId =>
  new Promise(resolve => {
    if (linkRelationId === null || linkRelationId === undefined || linkRelationId === '') {
      resolve(null);
      return;
    }
    db.transaction(tx => {
      tx.executeSql(
        `SELECT source_id FROM ${tableName.link_relation} WHERE link_relation_id = ? LIMIT 1`,
        [Number(linkRelationId)],
        (_tx, results) => resolve(results.rows.length ? results.rows.item(0)?.source_id : null),
        (_tx, error) => {
          console.error('getLinkRelationSourceId error:', error);
          resolve(null);
        },
      );
    });
  });

// Removes one link after the server confirms the unlink (action 'D').
export const deleteLinkRelation = linkRelationId =>
  new Promise(resolve => {
    if (linkRelationId === null || linkRelationId === undefined || linkRelationId === '') {
      resolve(false);
      return;
    }
    db.transaction(tx => {
      tx.executeSql(
        `DELETE FROM ${tableName.link_relation} WHERE link_relation_id = ?`,
        [Number(linkRelationId)],
        (_tx, results) => resolve(results.rowsAffected > 0),
        (_tx, error) => {
          console.error('deleteLinkRelation error:', error);
          resolve(false);
        },
      );
    });
  });

// Equipment linked to sourceEquipmentId with the given link_type, each row
// carrying its link_relation_id.
export const getLinkedEquipments = (sourceEquipmentId, linkType) =>
  new Promise(resolve => {
    // Equipment ids can be numbers, numeric strings or uuids (offline-created), so only
    // reject a missing id - a numeric check would drop uuids and Android's string ids.
    const sourceId = MathTruncStringHandler(sourceEquipmentId);
    const type = MathTruncStringHandler(linkType);
    if (sourceId == null || sourceId === '' || type == null || type === '') {
      resolve([]);
      return;
    }
    db.transaction(tx => {
      // No CASTs: casting a uuid to INTEGER would corrupt it. SQLite's column affinity
      // already matches 39325 with '39325'.
      tx.executeSql(
        `SELECT e.*, lr.link_relation_id, lr.link_type
           FROM ${tableName.link_relation} lr
           INNER JOIN equipment e ON e.equipment_id = lr.related_id
          WHERE lr.source_id = ? AND lr.link_type = ?
          ORDER BY lr.link_relation_id`,
        [sourceId, type],
        (_tx, results) => {
          const rows = [];
          for (let i = 0; i < results.rows.length; i++) {
            rows.push(results.rows.item(i));
          }
          resolve(rows);
        },
        (_tx, error) => {
          console.error('getLinkedEquipments error:', error);
          resolve([]);
        },
      );
    });
  });


// Equipment-to-equipment links (link_type 11).
export const getLinkedEquipmentsBySource = sourceEquipmentId =>
  getLinkedEquipments(sourceEquipmentId, notesTagsTypes.equipment);

// Temporary link_relation_id for a link made offline: one below the lowest local id,
// always negative so it can never collide with a server id synced down later.
// Replaced with the server's id when the queued add syncs.
// OLD: MAX(link_relation_id) + 1 - once server links are stored locally that can be
// the id of a real link elsewhere, and saving that link would overwrite the offline one.
export const getNextLinkRelationId = () =>
  new Promise(resolve => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT MIN(CAST(link_relation_id AS INTEGER)) AS min_id FROM ${tableName.link_relation}`,
        [],
        (_tx, results) => {
          const minId = Number(results.rows.length ? results.rows.item(0)?.min_id : 0);
          resolve(Math.min(Number.isFinite(minId) ? minId : 0, 0) - 1);
        },
        (_tx, error) => {
          console.error('getNextLinkRelationId error:', error);
          resolve(-Date.now());
        },
      );
    });
  });

// A temporary (offline) link_relation_id is negative; see getNextLinkRelationId.
export const isPendingLinkRelationId = linkRelationId => Number(linkRelationId) < 0;

// An id the server can take: a positive number. Offline-created equipment still has a
// uuid until it syncs, so a link touching it has to wait in the queue.
export const isServerLinkId = id => id == null || (typeof id === 'number' && id > 0);

// True when every equipment id in a link payload is one the server knows.
export const isLinkPayloadReady = payload =>
  [payload?.source_id, payload?.related_id, payload?.new_related_id].every(isServerLinkId);

// Unsynced link_relation transactions in upload order (the order getTransactions uses
// within the link_relation bucket), skipping excludeTransactionIds.
export const getQueuedLinkRelationTransactions = (excludeTransactionIds = []) =>
  new Promise(resolve => {
    const excludeClause = excludeTransactionIds.length
      ? `AND transaction_id NOT IN (${excludeTransactionIds.map(() => '?').join(',')})`
      : '';
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM Transactions
          WHERE server_sync = 0 AND table_name = ? ${excludeClause}
          ORDER BY priority ASC, transaction_id ASC`,
        [tableName.link_relation, ...excludeTransactionIds],
        (_tx, results) => {
          const rows = [];
          for (let i = 0; i < results.rows.length; i++) {
            rows.push(results.rows.item(i));
          }
          resolve(rows);
        },
        (_tx, error) => {
          console.error('getQueuedLinkRelationTransactions error:', error);
          resolve([]);
        },
      );
    });
  });

// Points an existing local link at another equipment (replace, action 'U').
export const updateLinkRelationRelatedId = (linkRelationId, newRelatedId) =>
  new Promise(resolve => {
    db.transaction(tx => {
      tx.executeSql(
        `UPDATE ${tableName.link_relation} SET related_id = ? WHERE link_relation_id = ?`,
        [newRelatedId, Number(linkRelationId)],
        (_tx, results) => resolve(results.rowsAffected > 0),
        (_tx, error) => {
          console.error('updateLinkRelationRelatedId error:', error);
          resolve(false);
        },
      );
    });
  });

// Unsynced link_relation transactions. While any exist the local table is ahead of the
// server, so a server refresh must not overwrite it.
export const hasPendingLinkRelationTransactions = () =>
  new Promise(resolve => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT COUNT(*) AS cnt FROM Transactions WHERE server_sync = 0 AND table_name = ?',
        [tableName.link_relation],
        (_tx, results) => resolve(Number(results.rows.item(0)?.cnt) > 0),
        (_tx, error) => {
          console.error('hasPendingLinkRelationTransactions error:', error);
          resolve(true);
        },
      );
    });
  });

// The queued add for an offline link (client_id = its temporary id), or null.
export const getQueuedLinkAdd = tempLinkRelationId =>
  new Promise(resolve => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM Transactions
          WHERE server_sync = 0 AND table_name = ? AND transaction_type = ? AND client_id = ?
          LIMIT 1`,
        [tableName.link_relation, transactionType.TYPE_ADD, String(tempLinkRelationId)],
        (_tx, results) => resolve(results.rows.length ? results.rows.item(0) : null),
        (_tx, error) => {
          console.error('getQueuedLinkAdd error:', error);
          resolve(null);
        },
      );
    });
  });

// Drops the queued add for an offline link the server never saw (unlinked before sync).
// Scoped to link_relation so a matching client_id in another table is never touched.
export const cancelQueuedLinkAdd = tempLinkRelationId =>
  new Promise(resolve => {
    db.transaction(tx => {
      tx.executeSql(
        `UPDATE Transactions SET server_sync = 1
          WHERE server_sync = 0 AND table_name = ? AND transaction_type = ? AND client_id = ?`,
        [tableName.link_relation, transactionType.TYPE_ADD, String(tempLinkRelationId)],
        (_tx, results) => resolve(results.rowsAffected),
        (_tx, error) => {
          console.error('cancelQueuedLinkAdd error:', error);
          resolve(0);
        },
      );
    });
  });

// Rewrites a queued (not yet synced) transaction's payload, e.g. an offline link
// replaced before it reached the server.
export const updateQueuedLinkTransactionData = (transactionId, transactionData) =>
  new Promise(resolve => {
    db.transaction(tx => {
      tx.executeSql(
        'UPDATE Transactions SET transaction_data = ? WHERE transaction_id = ? AND server_sync = 0',
        [transactionData, transactionId],
        (_tx, results) => resolve(results.rowsAffected > 0),
        (_tx, error) => {
          console.error('updateQueuedLinkTransactionData error:', error);
          resolve(false);
        },
      );
    });
  });

// Makes the local links of one source match the server's rows (link_relation_equipments
// from /equipment/details). Callers check hasPendingLinkRelationTransactions first.
export const replaceLinkRelationsForSource = (sourceEquipmentId, linkType, serverRows) =>
  new Promise(resolve => {
    const rows = (serverRows || []).filter(row => Number(row?.link_relation_id) > 0);
    db.transaction(
      tx => {
        tx.executeSql(
          `DELETE FROM ${tableName.link_relation} WHERE source_id = ? AND link_type = ?`,
          [sourceEquipmentId, linkType],
        );
        rows.forEach(row => {
          tx.executeSql(
            `INSERT OR REPLACE INTO ${tableName.link_relation}
               (link_relation_id, link_type, source_id, related_id, created_by, created_date)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [
              Number(row.link_relation_id),
              Number(row.link_type ?? linkType),
              row.source_id ?? sourceEquipmentId,
              row.related_id,
              row.created_by ?? null,
              row.created_date ?? null,
            ],
          );
        });
      },
      error => {
        console.error('replaceLinkRelationsForSource error:', error);
        resolve(false);
      },
      () => resolve(true),
    );
  });

// Of the given equipment ids, the ones not in the local equipment table.
export const getMissingEquipmentIds = equipmentIds =>
  new Promise(resolve => {
    const ids = [...new Set((equipmentIds || []).filter(id => id != null && id !== ''))];
    if (!ids.length) {
      resolve([]);
      return;
    }
    db.transaction(tx => {
      tx.executeSql(
        `SELECT equipment_id FROM equipment WHERE equipment_id IN (${ids.map(() => '?').join(',')})`,
        ids,
        (_tx, results) => {
          const found = new Set();
          for (let i = 0; i < results.rows.length; i++) {
            found.add(String(results.rows.item(i)?.equipment_id));
          }
          resolve(ids.filter(id => !found.has(String(id))));
        },
        (_tx, error) => {
          console.error('getMissingEquipmentIds error:', error);
          resolve([]);
        },
      );
    });
  });

// An equipment created offline has synced: swap its uuid for the server id in local links.
export const updateLinkRelationEquipmentId = (clientUuid, serverId) =>
  new Promise(resolve => {
    if (clientUuid == null || serverId == null || String(clientUuid) === String(serverId)) {
      resolve();
      return;
    }
    db.transaction(
      tx => {
        tx.executeSql(
          `UPDATE ${tableName.link_relation} SET source_id = ? WHERE source_id = ?`,
          [serverId, clientUuid],
        );
        tx.executeSql(
          `UPDATE ${tableName.link_relation} SET related_id = ? WHERE related_id = ?`,
          [serverId, clientUuid],
        );
      },
      error => {
        console.error('updateLinkRelationEquipmentId error:', error);
        resolve();
      },
      () => resolve(),
    );
  });
