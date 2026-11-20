import db from '../SqliteMainDb';
import { useLoginDetailsStore } from '../../store/globalStore';
import Strings from '../../utils/Strings';

// Device-owned table (not part of the server schema, like parts/ai_alias): holds
// parts added to a work order's cart while offline, keyed per sponsor+wono+part so
// Registry.jsx can render them before the queued Transactions row ever syncs.
export const ensureRegistryCartTable = () =>
  new Promise(resolve => {
    db.transaction(tx => {
      tx.executeSql(
        `CREATE TABLE IF NOT EXISTS registry_cart(
          sponsor_id INTEGER,
          wono VARCHAR(50),
          whs_code VARCHAR(20),
          part_number VARCHAR(100),
          description TEXT,
          cost_method VARCHAR(20),
          line_item_count INTEGER,
          line_item_id VARCHAR(50),
          data TEXT,
          client_id VARCHAR(100),
          PRIMARY KEY (sponsor_id, wono, whs_code, part_number)
        )`,
        [],
        () => resolve(),
        (_tx, error) => {
          console.error('registry_cart ensure-table error:', error);
          resolve();
        },
      );
    });
  });

ensureRegistryCartTable();

// Caches the last successful online GET /PartList/ServiceOrder response per
// work order, so Registry.jsx can still render the previously-synced cart
// (not just locally-queued, not-yet-synced adds) when the device goes
// offline mid-session or the screen is opened fresh while already offline.
export const ensureRegistryCartSnapshotTable = () =>
  new Promise(resolve => {
    db.transaction(tx => {
      tx.executeSql(
        `CREATE TABLE IF NOT EXISTS registry_cart_snapshot(
          sponsor_id INTEGER,
          wono VARCHAR(50),
          data TEXT,
          PRIMARY KEY (sponsor_id, wono)
        )`,
        [],
        () => resolve(),
        (_tx, error) => {
          console.error('registry_cart_snapshot ensure-table error:', error);
          resolve();
        },
      );
    });
  });

ensureRegistryCartSnapshotTable();

const sponsor = () => useLoginDetailsStore.getState()?.[Strings.SPONSOR] || 0;

// Overwrites the cached server cart for this work order with the latest
// online response. Called after every successful fetch so the cache never
// shows a part the server has since removed.
export const cacheRegistryCartSnapshot = (wono, items) =>
  new Promise(resolve => {
    if (!wono) {
      resolve();
      return;
    }
    db.transaction(
      tx => {
        tx.executeSql(
          `INSERT OR REPLACE INTO registry_cart_snapshot (sponsor_id, wono, data) VALUES (?,?,?)`,
          [sponsor(), String(wono), JSON.stringify(items || [])],
          () => {},
          (_tx, error) => {
            console.error('registry_cart_snapshot save error:', error);
            return true;
          },
        );
      },
      () => resolve(),
      () => resolve(),
    );
  });

// Reads back the cached server cart for this work order (see
// cacheRegistryCartSnapshot above). Empty array if nothing's cached yet —
// e.g. this work order's Registry screen has never been opened online.
export const getRegistryCartSnapshot = wono =>
  new Promise(resolve => {
    if (!wono) {
      resolve([]);
      return;
    }
    db.transaction(tx => {
      tx.executeSql(
        `SELECT data FROM registry_cart_snapshot WHERE sponsor_id = ? AND wono = ?`,
        [sponsor(), String(wono)],
        (_tx, results) => {
          if (results.rows.length === 0) {
            resolve([]);
            return;
          }
          try {
            resolve(JSON.parse(results.rows.item(0).data || '[]'));
          } catch (e) {
            resolve([]);
          }
        },
        (_tx, error) => {
          console.error('registry_cart_snapshot read error:', error);
          resolve([]);
        },
      );
    });
  });

// Drops one item from the cached server cart (see cacheRegistryCartSnapshot
// above) by line_item_id. Used when a synced part is deleted while offline —
// without this, getRegistryCartSnapshot keeps resurrecting the deleted part on
// every focus/refresh until the next successful online fetch overwrites the
// whole snapshot.
export const removeItemFromRegistryCartSnapshot = (wono, lineItemId) =>
  new Promise(resolve => {
    if (!wono || lineItemId == null) {
      resolve();
      return;
    }
    getRegistryCartSnapshot(wono).then(items => {
      const filtered = (items || []).filter(
        item => String(item.line_item_id) !== String(lineItemId),
      );
      if (filtered.length === items.length) {
        resolve();
        return;
      }
      cacheRegistryCartSnapshot(wono, filtered).then(resolve);
    });
  });

// Pure merge: overlays a Registry save payload (one entry per changed line,
// the same shape sent to addPartToCartApi) onto a list of cart items by
// line_item_id, applying the new quantity and any serial check/uncheck
// selections. Shared by applyRegistryCartChangesToSnapshot (overlays onto the
// cached snapshot right after a save) and Registry.jsx's handleCartResponse
// (overlays onto a fresh *server* response, so a GET that lands before a
// queued edit has synced doesn't revert it back to the pre-edit value — see
// the comment there for why that race exists).
export const applyRegistryPayloadToItems = (items, payload) => {
  if (!Array.isArray(payload) || payload.length === 0) return items;
  const payloadById = new Map(payload.map(entry => [String(entry.line_item_id), entry]));
  return (items || []).map(item => {
    const entry = payloadById.get(String(item.line_item_id));
    if (!entry) return item;
    const next = { ...item };
    if (entry.qtyshipped != null) {
      next.line_item_count = entry.qtyshipped;
      next.extended_price = (next.net_price || next.unit_price || 0) * entry.qtyshipped;
    }
    // Registry edits carry lineStatus only when the status was changed, so a
    // queued status change shows until it syncs, and count-only edits leave it.
    if (entry.lineStatus) next.LineStatus = entry.lineStatus;
    const wrapper = Array.isArray(entry.serialnumbers) ? entry.serialnumbers[0] : null;
    if (wrapper && Array.isArray(next.data)) {
      const checkedMap = new Map((wrapper.checked_serialnumbers || []).map(s => [s.SerialNo, s]));
      const uncheckedSet = new Set((wrapper.unchecked_serialnumbers || []).map(s => s.SerialNo));
      next.data = next.data.map(serial => {
        if (checkedMap.has(serial.serialNo)) {
          const sel = checkedMap.get(serial.serialNo);
          return { ...serial, matched: true, ...(sel.Cost !== undefined ? { edit_cost: sel.Cost } : {}) };
        }
        if (uncheckedSet.has(serial.serialNo)) {
          return { ...serial, matched: false };
        }
        return serial;
      });
    }
    return next;
  });
};

// Applies a just-saved Registry quantity/serial-check edit onto the cached
// server cart (see cacheRegistryCartSnapshot). Used alongside
// saveRegistryCartChangesAsync so an edit made offline — or one whose online
// save failed and got queued — isn't reverted back to the old count/serials on
// the next offline focus/refresh before the queued transaction gets to sync.
export const applyRegistryCartChangesToSnapshot = (wono, payload) =>
  new Promise(resolve => {
    if (!wono || !Array.isArray(payload) || payload.length === 0) {
      resolve();
      return;
    }
    getRegistryCartSnapshot(wono).then(items => {
      if (!items.length) {
        resolve();
        return;
      }
      const updated = applyRegistryPayloadToItems(items, payload);
      // A registry_cart row keyed to this same part+warehouse (see
      // upsertRegistryCartItems's primary key) is normally only staged for a
      // brand-new, not-yet-synced add (stored with a null line_item_id — see
      // upsertRegistryCartItems). Since every payload entry here is an edit to
      // an EXISTING line, a row that ALREADY carries a real line_item_id for
      // this same part+warehouse can only be a stale leftover (e.g. from an
      // edit that, before this fix, got mistakenly staged there — see
      // DynamicScreenHeader's split save) that would otherwise shadow the
      // snapshot update above on the next offline merge (see
      // getPartsinCartList). deleteStaleRegistryLineRow only ever removes
      // THAT kind of row — a genuinely-pending new add (null line_item_id) for
      // the same part+warehouse is never touched, even if one is being saved
      // in the very same Save tap (see DynamicScreenHeader.handleSave).
      Promise.all(
        payload.map(entry => deleteStaleRegistryLineRow(wono, entry.itemno, entry.whscode)),
      )
        .then(() => cacheRegistryCartSnapshot(wono, updated))
        .then(resolve);
    });
  });

// Combines a previously-staged row's serial selections with a new add's, so a
// second offline add for the same part doesn't erase the serial(s) checked by
// an earlier, still-unsynced add. New entries win over old ones for the same
// SerialNo (e.g. an updated cost), and a serial the new payload explicitly
// unchecks is dropped even if the old payload had it checked.
const mergeSerialWrappers = (oldWrapper, newWrapper) => {
  const oldChecked = oldWrapper?.checked_serialnumbers || [];
  const oldUnchecked = oldWrapper?.unchecked_serialnumbers || [];
  const newChecked = newWrapper?.checked_serialnumbers || [];
  const newUnchecked = newWrapper?.unchecked_serialnumbers || [];

  const newCheckedMap = new Map(newChecked.map(s => [s.SerialNo, s]));
  const newUncheckedSet = new Set(newUnchecked.map(s => s.SerialNo));

  const mergedChecked = new Map();
  oldChecked.forEach(s => {
    if (!newUncheckedSet.has(s.SerialNo) && !newCheckedMap.has(s.SerialNo)) {
      mergedChecked.set(s.SerialNo, s);
    }
  });
  newChecked.forEach(s => mergedChecked.set(s.SerialNo, s));

  const mergedUnchecked = new Map();
  oldUnchecked.forEach(s => {
    if (!newCheckedMap.has(s.SerialNo)) mergedUnchecked.set(s.SerialNo, s);
  });
  newUnchecked.forEach(s => mergedUnchecked.set(s.SerialNo, s));

  return {
    checked_serialnumbers: Array.from(mergedChecked.values()),
    unchecked_serialnumbers: Array.from(mergedUnchecked.values()),
  };
};

// Upserts one queued "add to cart" payload (the array sent to addPartToCartApi)
// so it shows up locally until the matching transaction finishes syncing. Reads
// back any row already staged at the same (sponsor, wono, whs_code,
// part_number) first and merges into it — a blind REPLACE would otherwise
// erase a serial checked/quantity added by an earlier, still-unsynced add for
// the same part (see mergeSerialWrappers above).
export const upsertRegistryCartItems = (wono, items, clientId) =>
  new Promise(resolve => {
    if (!Array.isArray(items) || items.length === 0 || !wono) {
      resolve();
      return;
    }
    const sponsorId = sponsor();
    const validItems = items.filter(item => item?.itemno);
    if (validItems.length === 0) {
      resolve();
      return;
    }

    db.transaction(
      tx => {
        validItems.forEach(item => {
          tx.executeSql(
            `SELECT line_item_count, data FROM registry_cart
             WHERE sponsor_id = ? AND wono = ? AND whs_code = ? AND part_number = ?`,
            [sponsorId, String(wono), item?.whscode || '', item.itemno],
            (_tx, results) => {
              let mergedCount = item?.qtyshipped ?? 0;
              let mergedWrapper = Array.isArray(item?.serialnumbers) ? item.serialnumbers[0] : null;

              if (results.rows.length > 0) {
                const existing = results.rows.item(0);
                mergedCount += existing.line_item_count || 0;
                let existingSelections = [];
                try {
                  existingSelections = JSON.parse(existing.data || '[]');
                } catch (e) {
                  existingSelections = [];
                }
                const existingWrapper = Array.isArray(existingSelections)
                  ? existingSelections[0]
                  : null;
                if (existingWrapper) {
                  mergedWrapper = mergeSerialWrappers(existingWrapper, mergedWrapper);
                }
              }

              tx.executeSql(
                `INSERT OR REPLACE INTO registry_cart (
                  sponsor_id, wono, whs_code, part_number, description, cost_method,
                  line_item_count, line_item_id, data, client_id
                ) VALUES (?,?,?,?,?,?,?,?,?,?)`,
                [
                  sponsorId,
                  String(wono),
                  item?.whscode || '',
                  item.itemno,
                  item?.description || '',
                  item?.cost_method != null ? String(item.cost_method) : '',
                  mergedCount,
                  item?.line_item_id || null,
                  JSON.stringify(mergedWrapper ? [mergedWrapper] : []),
                  clientId || null,
                ],
                () => {},
                (__tx, error) => {
                  console.error('registry_cart insert error:', error);
                  return true;
                },
              );
            },
            (_tx, error) => {
              console.error('registry_cart existing-row read error:', error);
              return true;
            },
          );
        });
      },
      () => resolve(),
      () => resolve(),
    );
  });

// `rc.data` holds the checked/unchecked SerialNo selections the user made at
// save time (the shape DynamicScreenHeader/Registry build for the API body:
// [{ checked_serialnumbers: [{SerialNo, matched, cost}], unchecked_serialnumbers: [...] }]),
// not the part's actual serial list — that only exists in the parts catalog.
// Overlay the selections onto the catalog's serial list so the real serial
// numbers (and their checked state) render instead of the raw selection blob.
const mergeSerialSelections = (catalogSerials, storedSelections) => {
  const wrapper = Array.isArray(storedSelections) ? storedSelections[0] : null;
  const checkedBySerial = new Map(
    (wrapper?.checked_serialnumbers || []).map(s => [s.SerialNo, s]),
  );
  return (catalogSerials || []).map(serial => {
    const selection = checkedBySerial.get(serial.serialNo);
    if (!selection) return { ...serial, matched: false };
    return {
      ...serial,
      matched: true,
      ...(selection.cost !== undefined ? { edit_cost: selection.cost } : {}),
    };
  });
};

// The cart-add payload only carries part number/qty/warehouse — manufacturer,
// price, stock-on-hand and the serial catalog for display come from the parts
// catalog table (synced by PostLoginSync into `parts`), joined in here by
// part+warehouse.
export const getRegistryCartItems = wono =>
  new Promise(resolve => {
    if (!wono) {
      resolve([]);
      return;
    }
    db.transaction(tx => {
      tx.executeSql(
        `SELECT rc.*,
                p.manufacturer_code AS catalog_manufacturer_code,
                p.manufacturer_description AS catalog_manufacturer_description,
                p.net_price AS catalog_net_price,
                p.unit_price AS catalog_unit_price,
                p.quantity_on_hand AS catalog_quantity_on_hand,
                p.cost_method AS catalog_cost_method,
                p.data AS catalog_data
         FROM registry_cart rc
         LEFT JOIN parts p
           ON p.sponsor_id = rc.sponsor_id AND p.whs_code = rc.whs_code AND p.part_number = rc.part_number
         WHERE rc.sponsor_id = ? AND rc.wono = ?`,
        [sponsor(), String(wono)],
        (_tx, results) => {
          const rows = [];
          for (let i = 0; i < results.rows.length; i++) {
            const row = results.rows.item(i);
            let selections = [];
            try {
              selections = JSON.parse(row.data || '[]');
            } catch (e) {
              selections = [];
            }
            let catalogSerials = [];
            try {
              catalogSerials = JSON.parse(row.catalog_data || '[]');
            } catch (e) {
              catalogSerials = [];
            }
            const netPrice = row.catalog_net_price ?? row.catalog_unit_price ?? 0;
            rows.push({
              line_item_id: row.line_item_id || `pending-${row.part_number}-${row.whs_code}`,
              part_number: row.part_number,
              description: row.description,
              WhsCode: row.whs_code,
              cost_method: row.catalog_cost_method || row.cost_method,
              line_item_count: row.line_item_count,
              manufacturer_code: row.catalog_manufacturer_code,
              manufacturer_description: row.catalog_manufacturer_description,
              net_price: netPrice,
              extended_price: netPrice * (row.line_item_count || 0),
              quantity_on_hand: row.catalog_quantity_on_hand,
              data: mergeSerialSelections(catalogSerials, selections),
              pending: true,
              client_id: row.client_id,
            });
          }
          resolve(rows);
        },
        (_tx, error) => {
          console.error('getRegistryCartItems error:', error);
          resolve([]);
        },
      );
    });
  });

// Persists an increment/decrement/manual-quantity edit made (while offline) on a
// pending row — one staged by upsertRegistryCartItems that has no server
// line_item_id yet, so there's no existing line for saveRegistryCartChangesAsync
// to edit. Without this, CartList's +/- only ever changes the in-memory
// RegistrycartCounter, and the next getRegistryCartItems read (on Save-completion
// or refocus) overwrites it with the stale count still sitting in this row.
export const updateRegistryCartItemCount = (wono, partNumber, whsCode, count) =>
  new Promise(resolve => {
    if (!wono || !partNumber) {
      resolve();
      return;
    }
    db.transaction(
      tx => {
        tx.executeSql(
          `UPDATE registry_cart SET line_item_count = ? WHERE sponsor_id = ? AND wono = ? AND whs_code = ? AND part_number = ?`,
          [count ?? 0, sponsor(), String(wono), whsCode || '', partNumber],
          () => {},
          (_tx, error) => {
            console.error('registry_cart update-count error:', error);
            return true;
          },
        );
      },
      () => resolve(),
      () => resolve(),
    );
  });

// Removes one pending (offline-added) row the user deleted from the cart before
// it ever synced — without this, getRegistryCartItems keeps resurrecting it on
// every focus/refresh since the queued add is still sitting in registry_cart.
export const deleteRegistryCartItem = (wono, partNumber, whsCode) =>
  new Promise(resolve => {
    if (!wono || !partNumber) {
      resolve();
      return;
    }
    db.transaction(
      tx => {
        tx.executeSql(
          `DELETE FROM registry_cart WHERE sponsor_id = ? AND wono = ? AND whs_code = ? AND part_number = ?`,
          [sponsor(), String(wono), whsCode || '', partNumber],
          () => {},
          (_tx, error) => {
            console.error('registry_cart delete-item error:', error);
            return true;
          },
        );
      },
      () => resolve(),
      () => resolve(),
    );
  });

// Like deleteRegistryCartItem, but only removes a row that already carries a
// real server line_item_id — used by applyRegistryCartChangesToSnapshot to
// clean up a stale existing-line leftover without ever touching a genuinely-
// pending brand-new add (always stored with a null line_item_id — see
// upsertRegistryCartItems), even one for the same part+warehouse staged in the
// very same Save tap.
export const deleteStaleRegistryLineRow = (wono, partNumber, whsCode) =>
  new Promise(resolve => {
    if (!wono || !partNumber) {
      resolve();
      return;
    }
    db.transaction(
      tx => {
        tx.executeSql(
          `DELETE FROM registry_cart WHERE sponsor_id = ? AND wono = ? AND whs_code = ? AND part_number = ? AND line_item_id IS NOT NULL`,
          [sponsor(), String(wono), whsCode || '', partNumber],
          () => {},
          (_tx, error) => {
            console.error('registry_cart stale-line-row delete error:', error);
            return true;
          },
        );
      },
      () => resolve(),
      () => resolve(),
    );
  });

// Offline counterpart to the server re-fetch that, online, already reflects
// consumed serials/reduced stock after an add-to-cart. Sums every not-yet-synced
// registry_cart row for this warehouse (across all work orders — stock-on-hand
// is shared) into per-part reserved qty + checked serial numbers, so the Parts
// Catalog list (see PartsScreen.getPartsList's offline branch) can overlay them
// onto the raw `parts` snapshot, which upsertRegistryCartItems never touches.
export const getPendingReservationsByWarehouse = whsCode =>
  new Promise(resolve => {
    if (!whsCode) {
      resolve({});
      return;
    }
    db.transaction(tx => {
      tx.executeSql(
        `SELECT part_number, line_item_count, data FROM registry_cart WHERE sponsor_id = ? AND whs_code = ?`,
        [sponsor(), whsCode],
        (_tx, results) => {
          const reservations = {};
          for (let i = 0; i < results.rows.length; i++) {
            const row = results.rows.item(i);
            let selections = [];
            try {
              selections = JSON.parse(row.data || '[]');
            } catch (e) {
              selections = [];
            }
            const wrapper = Array.isArray(selections) ? selections[0] : null;
            const checkedSerials = (wrapper?.checked_serialnumbers || []).map(s => s.SerialNo);
            const existing = reservations[row.part_number] || {
              reservedQty: 0,
              checkedSerialNos: new Set(),
            };
            existing.reservedQty += row.line_item_count || 0;
            checkedSerials.forEach(sn => existing.checkedSerialNos.add(sn));
            reservations[row.part_number] = existing;
          }
          resolve(reservations);
        },
        (_tx, error) => {
          console.error('registry_cart pending-reservations error:', error);
          resolve({});
        },
      );
    });
  });

// Called once the queued transaction behind these rows has synced — the server
// is authoritative again at that point, so the local placeholder rows are dropped.
export const clearRegistryCartByClientId = clientId =>
  new Promise(resolve => {
    if (!clientId) {
      resolve();
      return;
    }
    db.transaction(
      tx => {
        tx.executeSql(
          `DELETE FROM registry_cart WHERE sponsor_id = ? AND client_id = ?`,
          [sponsor(), clientId],
          () => {},
          (_tx, error) => {
            console.error('registry_cart delete error:', error);
            return true;
          },
        );
      },
      () => resolve(),
      () => resolve(),
    );
  });
