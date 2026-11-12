import db from '../SqliteMainDb';
import { useLoginDetailsStore } from '../../store/globalStore';
import Strings from '../../utils/Strings';

// Device-owned table (not part of the server schema, like registry_cart): the
// work order cart lines the AI assistant added, per conversation, so the chat
// can show them again when it is reopened. The server keeps no record of which
// lines came from the AI. line_item_id is null for a part added offline until
// the work order's cart is next read with it in.
export const ensureAiAddedPartsTable = () =>
  new Promise(resolve => {
    db.transaction(tx => {
      tx.executeSql(
        `CREATE TABLE IF NOT EXISTS ai_added_parts(
          sponsor_id INTEGER,
          session_id VARCHAR(50),
          wono VARCHAR(50),
          part_number VARCHAR(100),
          line_item_id VARCHAR(50),
          description TEXT,
          added_at TEXT,
          PRIMARY KEY (sponsor_id, session_id, wono, part_number)
        )`,
        [],
        () => resolve(),
        (_tx, error) => {
          console.error('ai_added_parts ensure-table error:', error);
          resolve();
        },
      );
    });
  });

ensureAiAddedPartsTable();

const sponsor = () => useLoginDetailsStore.getState()?.[Strings.SPONSOR] || 0;

// lines: [{ part_number, line_item_id, description }]. A part added again in
// the same conversation keeps one row, with the newest line id.
export const recordAiAddedParts = (sessionId, wono, lines) =>
  new Promise(resolve => {
    const valid = (lines || []).filter(line => line?.part_number);
    if (!sessionId || !wono || valid.length === 0) {
      resolve();
      return;
    }
    const sponsorId = sponsor();
    const now = new Date().toISOString();
    db.transaction(
      tx => {
        valid.forEach(line => {
          tx.executeSql(
            `INSERT OR REPLACE INTO ai_added_parts
              (sponsor_id, session_id, wono, part_number, line_item_id, description, added_at)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
              sponsorId,
              String(sessionId),
              String(wono),
              String(line.part_number),
              line.line_item_id == null ? null : String(line.line_item_id),
              line.description || '',
              now,
            ],
          );
        });
      },
      error => {
        console.error('ai_added_parts write error:', error);
        resolve();
      },
      () => resolve(),
    );
  });

export const getAiAddedParts = sessionId =>
  new Promise(resolve => {
    if (!sessionId) {
      resolve([]);
      return;
    }
    db.transaction(tx => {
      tx.executeSql(
        `SELECT wono, part_number, line_item_id, description, added_at FROM ai_added_parts
          WHERE sponsor_id = ? AND session_id = ? ORDER BY added_at`,
        [sponsor(), String(sessionId)],
        (_tx, res) => {
          const rows = [];
          for (let i = 0; i < res.rows.length; i++) rows.push(res.rows.item(i));
          resolve(rows);
        },
        (_tx, error) => {
          console.error('ai_added_parts read error:', error);
          resolve([]);
        },
      );
    });
  });

// Fills in the server line id of a part that was added offline, once it is
// seen in the work order's cart.
export const setAiAddedPartLineId = (sessionId, wono, partNumber, lineItemId) =>
  new Promise(resolve => {
    db.transaction(
      tx => {
        tx.executeSql(
          `UPDATE ai_added_parts SET line_item_id = ?
            WHERE sponsor_id = ? AND session_id = ? AND wono = ? AND part_number = ?`,
          [String(lineItemId), sponsor(), String(sessionId), String(wono), String(partNumber)],
        );
      },
      () => resolve(),
      () => resolve(),
    );
  });
