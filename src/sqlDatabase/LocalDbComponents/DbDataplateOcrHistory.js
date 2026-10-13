import db from '../SqliteMainDb';
import { useLoginDetailsStore } from '../../store/globalStore';
import Strings from '../../utils/Strings';

const MIN_HISTORY_SIMILARITY = 0.2;
const HISTORY_LOOKUP_LIMIT = 200;

export const ensureDataplateOcrHistoryTable = () =>
  new Promise(resolve => {
    db.transaction(tx => {
      tx.executeSql(
        `CREATE TABLE IF NOT EXISTS dataplate_ocr_history(dataplate_ocr_history_id INTEGER PRIMARY KEY AUTOINCREMENT, sponsor_id INTEGER, equipment_type VARCHAR(80), manufacturer_name VARCHAR(150), model VARCHAR(100), serial_number VARCHAR(50), raw_ocr_text TEXT, created_date TEXT)`,
        [],
        () => resolve(),
        (_tx, error) => {
          console.error('dataplate_ocr_history ensure-table error:', error);
          resolve();
        },
      );
    });
  });

ensureDataplateOcrHistoryTable();

const normalizeTokens = text =>
  (text || '')
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(t => t.length > 1);

const tokenSimilarity = (queryTokens, candidateTokens) => {
  if (queryTokens.length === 0 || candidateTokens.size === 0) return 0;
  const matches = queryTokens.filter(t => candidateTokens.has(t)).length;
  return matches / Math.max(queryTokens.length, candidateTokens.size);
};

/**
 * Persists a Gemini-confirmed dataplate result so it can be used offline
 * to approximate MFG/Model on future scans of similar-looking dataplates.
 */
export const saveConfirmedDataplateResult = ({
  equipmentType,
  manufacturerName,
  model,
  serialNumber,
  rawOcrText,
}) => {
  if (!manufacturerName && !model) return;
  const sponsorId = useLoginDetailsStore.getState()?.[Strings.SPONSOR];

  db.transaction(tx => {
    tx.executeSql(
      `INSERT INTO dataplate_ocr_history
        (sponsor_id, equipment_type, manufacturer_name, model, serial_number, raw_ocr_text, created_date)
       VALUES (?, ?, ?, ?, ?, ?, datetime('now'))`,
      [
        sponsorId || 0,
        equipmentType || '',
        manufacturerName || '',
        model || '',
        serialNumber || '',
        rawOcrText || '',
      ],
      () => {},
      (_tx, error) => {
        console.error('saveConfirmedDataplateResult error:', error);
      },
    );
  });
};

/**
 * Finds the closest previously-confirmed dataplate (by raw OCR text token overlap)
 * for offline use when the on-device parser can't confidently extract MFG/Model.
 * Returns null when nothing in local history is similar enough to trust.
 */
export const findClosestDataplateMatch = rawOcrText => {
  const sponsorId = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  const queryTokens = normalizeTokens(rawOcrText);

  return new Promise(resolve => {
    if (queryTokens.length === 0) {
      resolve(null);
      return;
    }

    db.transaction(tx => {
      tx.executeSql(
        `SELECT equipment_type, manufacturer_name, model, raw_ocr_text FROM dataplate_ocr_history
         WHERE sponsor_id = ? ORDER BY dataplate_ocr_history_id DESC LIMIT ?`,
        [sponsorId || 0, HISTORY_LOOKUP_LIMIT],
        (_tx, results) => {
          let best = null;
          let bestScore = 0;
          for (let i = 0; i < results.rows.length; i++) {
            const row = results.rows.item(i);
            const candidateTokens = new Set(normalizeTokens(row.raw_ocr_text));
            const score = tokenSimilarity(queryTokens, candidateTokens);
            if (score > bestScore) {
              bestScore = score;
              best = row;
            }
          }

          if (best && bestScore >= MIN_HISTORY_SIMILARITY) {
            resolve({
              equipmentType: best.equipment_type || '',
              manufacturerName: best.manufacturer_name || '',
              model: best.model || '',
              confidence: bestScore,
            });
          } else {
            resolve(null);
          }
        },
        (_tx, error) => {
          console.error('findClosestDataplateMatch error:', error);
          resolve(null);
        },
      );
    });
  });
};

const normalizeModelKey = text =>
  String(text || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .replace(/[OQD]/g, '0')
    .replace(/[IL]/g, '1')
    .replace(/S/g, '5')
    .replace(/B/g, '8')
    .replace(/Z/g, '2');

export const findHistoryByModelInText = rawOcrText => {
  const sponsorId = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  const haystack = normalizeModelKey(rawOcrText);

  return new Promise(resolve => {
    if (haystack.length < 6) {
      resolve(null);
      return;
    }

    db.transaction(tx => {
      tx.executeSql(
        `SELECT equipment_type, manufacturer_name, model FROM dataplate_ocr_history
         WHERE sponsor_id = ? AND TRIM(IFNULL(model, '')) <> ''
         ORDER BY dataplate_ocr_history_id DESC LIMIT ?`,
        [sponsorId || 0, HISTORY_LOOKUP_LIMIT],
        (_tx, results) => {
          let best = null;
          let bestLength = 0;
          for (let i = 0; i < results.rows.length; i++) {
            const row = results.rows.item(i);
            const key = normalizeModelKey(row.model);
            if (key.length >= 6 && key.length > bestLength && haystack.includes(key)) {
              best = row;
              bestLength = key.length;
            }
          }
          resolve(
            best
              ? {
                  equipmentType: best.equipment_type || '',
                  manufacturerName: best.manufacturer_name || '',
                  model: best.model || '',
                }
              : null,
          );
        },
        (_tx, error) => {
          console.error('findHistoryByModelInText error:', error);
          resolve(null);
        },
      );
    });
  });
};

const queryFirstRow = (sql, params) =>
  new Promise(resolve => {
    db.transaction(tx => {
      tx.executeSql(
        sql,
        params,
        (_tx, results) => resolve(results.rows.length > 0 ? results.rows.item(0) : null),
        (_tx, error) => {
          console.error('findEquipmentTypeForModel error:', error);
          resolve(null);
        },
      );
    });
  });

export const findEquipmentTypeForModel = async model => {
  const normalized = String(model || '').trim();
  if (!normalized || normalized.toUpperCase() === 'UNKNOWN') return '';

  const fromEquipment = await queryFirstRow(
    `SELECT equipment_type FROM equipment
     WHERE UPPER(TRIM(model_number)) = UPPER(?)
       AND TRIM(IFNULL(equipment_type, '')) <> ''
     ORDER BY modified_date DESC LIMIT 1`,
    [normalized],
  );
  if (fromEquipment?.equipment_type) return fromEquipment.equipment_type;

  const sponsorId = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  const fromHistory = await queryFirstRow(
    `SELECT equipment_type FROM dataplate_ocr_history
     WHERE sponsor_id = ? AND UPPER(TRIM(model)) = UPPER(?)
       AND TRIM(IFNULL(equipment_type, '')) <> ''
     ORDER BY dataplate_ocr_history_id DESC LIMIT 1`,
    [sponsorId || 0, normalized],
  );
  return fromHistory?.equipment_type || '';
};
