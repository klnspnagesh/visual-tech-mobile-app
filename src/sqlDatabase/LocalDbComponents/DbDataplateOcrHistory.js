import db from '../SqliteMainDb';
import { useLoginDetailsStore } from '../../store/globalStore';
import Strings from '../../utils/Strings';

const MIN_HISTORY_SIMILARITY = 0.2;
const HISTORY_LOOKUP_LIMIT = 200;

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
        `SELECT manufacturer_name, model, raw_ocr_text FROM dataplate_ocr_history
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
