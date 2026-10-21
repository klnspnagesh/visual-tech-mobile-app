import db from '../SqliteMainDb';
import { useLoginDetailsStore } from '../../store/globalStore';
import Strings from '../../utils/Strings';

// Device-owned table (not part of the server schema, like ai_alias) so the
// parts catalog is available offline. Keyed per sponsor+warehouse+part so a
// resync for one warehouse doesn't touch another's rows.
export const ensurePartsTable = () =>
  new Promise(resolve => {
    db.transaction(tx => {
      tx.executeSql(
        `CREATE TABLE IF NOT EXISTS parts(
          sponsor_id INTEGER,
          whs_code VARCHAR(20),
          part_number VARCHAR(100),
          description TEXT,
          unit_price REAL,
          net_price REAL,
          estimated_price REAL,
          extended_price REAL,
          data TEXT,
          cost REAL,
          cost_method VARCHAR(20),
          quantity_on_hand REAL,
          line_item_count INTEGER,
          manufacturer_code VARCHAR(50),
          manufacturer_description TEXT,
          interface_number VARCHAR(50),
          line_item_id VARCHAR(50),
          PRIMARY KEY (sponsor_id, whs_code, part_number)
        )`,
        [],
        () => resolve(),
        (_tx, error) => {
          console.error('parts ensure-table error:', error);
          resolve();
        },
      );
    });
  });

ensurePartsTable();

const sponsor = () => useLoginDetailsStore.getState()?.[Strings.SPONSOR] || 0;

// Split into smaller batches to avoid SQLite's bound-parameter limit (17 cols/row).
const PARTS_INSERT_BATCH_SIZE = 50;

// Full replace for one warehouse: parts removed/re-priced server-side must
// disappear locally too, so the old rows for this sponsor+warehouse are
// cleared before the fresh list is inserted.
export const replacePartsData = (whsCode, rows) =>
  new Promise((resolve, reject) => {
    if (!Array.isArray(rows)) {
      resolve();
      return;
    }
    const sponsorId = sponsor();
    db.transaction(
      tx => {
        tx.executeSql(
          `DELETE FROM parts WHERE sponsor_id = ? AND whs_code = ?`,
          [sponsorId, whsCode],
          () => {},
          (_tx, error) => {
            console.error('parts delete error:', error);
            return true;
          },
        );

        for (let i = 0; i < rows.length; i += PARTS_INSERT_BATCH_SIZE) {
          const batch = rows.slice(i, i + PARTS_INSERT_BATCH_SIZE);
          const placeholders = batch.map(() => `(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).join(',');
          const params = batch.flatMap(item => [
            sponsorId,
            item?.WhsCode || whsCode || null,
            item?.part_number || null,
            item?.description || '',
            item?.unit_price ?? 0,
            item?.net_price ?? 0,
            item?.estimated_price ?? 0,
            item?.extended_price ?? 0,
            JSON.stringify(item?.data ?? []),
            item?.cost ?? 0,
            item?.cost_method || null,
            item?.quantity_on_hand ?? 0,
            item?.line_item_count ?? null,
            item?.manufacturer_code || null,
            item?.manufacturer_description || null,
            item?.interface_number || null,
            item?.line_item_id || null,
          ]);

          tx.executeSql(
            `INSERT OR REPLACE INTO parts (
              sponsor_id, whs_code, part_number, description, unit_price, net_price,
              estimated_price, extended_price, data, cost, cost_method, quantity_on_hand,
              line_item_count, manufacturer_code, manufacturer_description, interface_number, line_item_id
            ) VALUES ${placeholders}`,
            params,
            () => {},
            (_tx, error) => {
              console.error('parts insert error:', error);
              return true;
            },
          );
        }
      },
      reject,
      resolve,
    );
  });

export const getPartsByWarehouse = whsCode =>
  new Promise(resolve => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM parts WHERE sponsor_id = ? AND whs_code = ?`,
        [sponsor(), whsCode],
        (_tx, results) => {
          const parts = [];
          for (let i = 0; i < results.rows.length; i++) {
            const row = results.rows.item(i);
            let data = [];
            try {
              data = JSON.parse(row.data || '[]');
            } catch (e) {
              data = [];
            }
            parts.push({ ...row, data });
          }
          resolve(parts);
        },
        (_tx, error) => {
          console.error('getPartsByWarehouse error:', error);
          resolve([]);
        },
      );
    });
  });

// Fallback for when the technician's own warehouse has no local rows: pull
// parts across every warehouse synced for this sponsor instead of just one.
export const getAllWarehousesParts = () =>
  new Promise(resolve => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM parts WHERE sponsor_id = ?`,
        [sponsor()],
        (_tx, results) => {
          const parts = [];
          for (let i = 0; i < results.rows.length; i++) {
            const row = results.rows.item(i);
            let data = [];
            try {
              data = JSON.parse(row.data || '[]');
            } catch (e) {
              data = [];
            }
            parts.push({ ...row, data });
          }
          resolve(parts);
        },
        (_tx, error) => {
          console.error('getAllWarehousesParts error:', error);
          resolve([]);
        },
      );
    });
  });

// Overlays not-yet-synced offline cart adds (see
// DbRegistryCart.getPendingReservationsByWarehouse) onto a `parts` snapshot so a
// serial checked/added to cart while offline shows as matched and the stock
// count is reduced immediately — the same thing the online flow gets for free
// by re-fetching the catalog from the server after every add.
export const applyPendingReservations = (parts, reservations) =>
  (parts || []).map(part => {
    const reservation = reservations?.[part.part_number];
    if (!reservation) return part;
    const quantity_on_hand = Math.max(0, (part.quantity_on_hand || 0) - reservation.reservedQty);
    const data = Array.isArray(part.data)
      ? part.data.map(serial =>
          reservation.checkedSerialNos.has(serial.serialNo) ? { ...serial, matched: true } : serial,
        )
      : part.data;
    return { ...part, quantity_on_hand, data };
  });
