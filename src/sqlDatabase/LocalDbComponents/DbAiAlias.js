import db from '../SqliteMainDb';
import { useLoginDetailsStore } from '../../store/globalStore';
import Strings from '../../utils/Strings';

/**
 * AI_Alias — the label synonyms the AI keys off for each canonical dataplate
 * field (e.g. serialNumber -> "S/N", "SER NO", "N DE SERIE"). Two sources,
 * unioned locally: pulled from the backend (source='backend') and derived
 * on-device from each AI response (source='local'). The on-device parser
 * (analyzeDataplate) merges these into its label lists so it learns over time.
 */

// Script.json creates this table on login, but ensure it exists now too so the
// feature works mid-session without a re-login (CREATE IF NOT EXISTS is a no-op
// once it exists). Must stay byte-identical to the Script.json definition.
export const ensureAiAliasTable = () =>
  new Promise(resolve => {
    db.transaction(tx => {
      tx.executeSql(
        `CREATE TABLE IF NOT EXISTS ai_alias(ai_alias_id INTEGER PRIMARY KEY AUTOINCREMENT, sponsor_id INTEGER, field_key VARCHAR(50), alias VARCHAR(100), source VARCHAR(20), created_date TEXT, UNIQUE(sponsor_id, field_key, alias))`,
        [],
        () => resolve(),
        (_tx, error) => {
          console.error('ai_alias ensure-table error:', error);
          resolve();
        },
      );
    });
  });

ensureAiAliasTable();

const sponsor = () => useLoginDetailsStore.getState()?.[Strings.SPONSOR] || 0;

const insertAlias = (tx, fieldKey, alias, source) => {
  const clean = String(alias || '').trim().toUpperCase();
  if (!fieldKey || clean.length < 1) return;
  // INSERT OR IGNORE against UNIQUE(sponsor_id, field_key, alias) => unique only.
  tx.executeSql(
    `INSERT OR IGNORE INTO ai_alias (sponsor_id, field_key, alias, source, created_date)
     VALUES (?, ?, ?, ?, datetime('now'))`,
    [sponsor(), fieldKey, clean, source || 'local'],
    () => {},
    (_tx, error) => {
      console.error('insertAlias error:', error);
    },
  );
};

/**
 * Persist aliases derived on-device from an AI response.
 * @param {Array<{fieldKey: string, alias: string}>} entries - from deriveFieldAliases()
 */
export const saveDerivedAliases = entries => {
  if (!Array.isArray(entries) || entries.length === 0) return;
  db.transaction(tx => {
    entries.forEach(e => insertAlias(tx, e.fieldKey, e.alias, 'local'));
  });
};

/**
 * Replace this sponsor's backend aliases with the latest server list, so aliases
 * removed on the server are removed here too. Device-derived (source='local')
 * rows are kept. Accepts rows shaped either as {field_key, alias} (server) or
 * {fieldKey, alias}.
 * @param {Array<object>} rows
 */
export const replaceBackendAliases = rows => {
  if (!Array.isArray(rows)) return;
  db.transaction(tx => {
    tx.executeSql(
      `DELETE FROM ai_alias WHERE sponsor_id = ? AND source = 'backend'`,
      [sponsor()],
      () => {},
      (_tx, error) => {
        console.error('replaceBackendAliases delete error:', error);
      },
    );
    rows.forEach(r => insertAlias(tx, r.field_key ?? r.fieldKey, r.alias, 'backend'));
  });
};

/**
 * Load all aliases for the current sponsor, grouped by canonical field key,
 * ready to pass into analyzeDataplate(rawText, aliasesByField).
 * @returns {Promise<{[fieldKey: string]: string[]}>}
 */
export const getAiAliasesByField = () =>
  new Promise(resolve => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT field_key, alias FROM ai_alias WHERE sponsor_id = ?`,
        [sponsor()],
        (_tx, results) => {
          const byField = {};
          for (let i = 0; i < results.rows.length; i++) {
            const { field_key: fieldKey, alias } = results.rows.item(i);
            if (!fieldKey || !alias) continue;
            (byField[fieldKey] = byField[fieldKey] || []).push(alias);
          }
          resolve(byField);
        },
        (_tx, error) => {
          console.error('getAiAliasesByField error:', error);
          resolve({});
        },
      );
    });
  });
