// What the AI assistant may read from this device's SQLite database. The AI
// runs on the server; when it needs data it asks the app (a tool call) and the
// app answers from the local tables, which also hold edits not yet synced.
//
// Read only, enforced twice:
//   1. A lexical check: one SELECT/WITH statement, no DDL/DML/PRAGMA/ATTACH,
//      no reference to a hidden table or a column this user may not see.
//   2. SQLite itself: the statement is compiled with EXPLAIN first. Any opcode
//      that writes rejects it, and the OpenRead root pages name every table it
//      really touches (through aliases, views and subqueries alike), which is
//      what the per-table permissions are checked against.
// It then runs in a readTransaction, which the SQLite plugin also refuses to
// write in, with a row cap and long values cut short.

import db from '../../../sqlDatabase/SqliteMainDb';
import {
  isTableHidden,
  canViewTable,
  deniedColumnsFor,
  isColumnHidden,
} from './localDataPolicy';

const MAX_SQL_LENGTH = 4000;
const DEFAULT_ROW_LIMIT = 25;
const MAX_ROW_LIMIT = 100;
const MAX_VALUE_LENGTH = 500;
// Roughly what the server forwards to the model per tool result.
const MAX_RESULT_CHARS = 40000;
const QUERY_TIMEOUT_MS = 10000;

const FORBIDDEN_WORDS = new Set([
  'insert', 'update', 'delete', 'drop', 'alter', 'create', 'attach', 'detach',
  'pragma', 'vacuum', 'reindex', 'analyze', 'trigger', 'savepoint', 'release',
  'begin', 'commit', 'rollback', 'load_extension',
]);

// Opcodes that only appear in a statement that changes the database.
const WRITE_OPCODES = new Set([
  'OpenWrite', 'Destroy', 'Clear', 'CreateBtree', 'ParseSchema', 'DropTable',
  'DropIndex', 'DropTrigger', 'VUpdate', 'VCreate', 'VDestroy', 'SqlExec',
  'Vacuum', 'JournalMode', 'Expire',
]);
// Row writes, which a plain SELECT also does into its own scratch cursors
// (automatic indexes for joins, subquery and CTE results): a write only counts
// when its cursor (p1) is not one of those.
const CURSOR_WRITE_OPCODES = new Set(['Insert', 'Delete', 'IdxInsert', 'IdxDelete']);
const SCRATCH_CURSOR_OPCODES = new Set(['OpenEphemeral', 'OpenAutoindex', 'OpenPseudo', 'SorterOpen', 'OpenDup']);

const readRows = (sql, params = []) =>
  new Promise((resolve, reject) => {
    let settled = false;
    // The native query cannot be cancelled; the AI just gets an error instead
    // of the chat hanging on it.
    const timer = setTimeout(() => {
      settled = true;
      reject(new Error('The query took too long. Narrow it down.'));
    }, QUERY_TIMEOUT_MS);
    db.readTransaction(
      tx => {
        tx.executeSql(
          sql,
          params,
          (_tx, res) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            const rows = [];
            for (let i = 0; i < res.rows.length; i++) rows.push(res.rows.item(i));
            resolve(rows);
          },
          (_tx, error) => {
            if (!settled) {
              settled = true;
              clearTimeout(timer);
              reject(new Error(error?.message || String(error)));
            }
            return false;
          },
        );
      },
      error => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          reject(new Error(error?.message || String(error)));
        }
      },
    );
  });

// The statement with comments removed and string literals blanked, so words
// inside a value ('please delete this') are not mistaken for SQL. Quoted
// identifiers keep their name, lower-cased, so "Transactions" is still seen.
const stripForScan = sql =>
  sql
    .replace(/--[^\n]*/g, ' ')
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/'(?:[^']|'')*'/g, "''")
    .replace(/"((?:[^"]|"")*)"|`([^`]*)`|\[([^\]]*)\]/g, (_m, a, b, c) => ` ${a ?? b ?? c} `);

const identifiersOf = scanned =>
  new Set((scanned.toLowerCase().match(/[a-z_][a-z0-9_$]*/g) || []));

// Returns an error message, or null when the statement may be compiled.
const lexicalCheck = sql => {
  if (typeof sql !== 'string' || !sql.trim()) return 'No query was given.';
  if (sql.length > MAX_SQL_LENGTH) return 'The query is too long.';
  const scanned = stripForScan(sql).trim().replace(/;\s*$/, '');
  if (scanned.includes(';')) return 'Only one statement is allowed.';
  if (!/^(select|with)\b/i.test(scanned)) return 'Only SELECT queries are allowed.';
  if (/\breplace\s+into\b/i.test(scanned)) return 'Only SELECT queries are allowed.';
  const words = identifiersOf(scanned);
  for (const word of words) {
    if (FORBIDDEN_WORDS.has(word)) return `"${word}" is not allowed; queries are read only.`;
    if (word.startsWith('sqlite_') || word.startsWith('pragma_')) {
      return 'Use describe_local_schema for the schema.';
    }
    if (isTableHidden(word) || isColumnHidden(word)) return `"${word}" is not available to the assistant.`;
  }
  return null;
};

// root page -> { type, name, table } for tables and their indexes. Read fresh
// each time, not cached: login drops and recreates the server's tables, which
// moves them to new pages, and a stale map would check the wrong table.
const rootPages = async () => {
  const rows = await readRows(
    "SELECT type, name, rootpage, tbl_name FROM sqlite_master WHERE type IN ('table', 'index') AND rootpage > 0",
  );
  return new Map(
    rows.map(r => [Number(r.rootpage), { type: r.type, name: String(r.name), table: String(r.tbl_name) }]),
  );
};

// Column names by position, for a table or an index. Names come from
// sqlite_master, never from the AI.
const quoteName = name => `"${String(name).replace(/"/g, '""')}"`;
const columnNames = async page =>
  page.type === 'index'
    ? (await readRows(`PRAGMA index_info(${quoteName(page.name)})`))
        .sort((a, b) => a.seqno - b.seqno)
        .map(c => (c.name == null ? null : String(c.name).toLowerCase()))
    : (await readRows(`PRAGMA table_info(${quoteName(page.name)})`))
        .sort((a, b) => a.cid - b.cid)
        .map(c => String(c.name).toLowerCase());

// Compiles the statement and returns what it reads: { tables: Set<table>,
// columns: Map<table, Set<column>> }, or throws if it would write.
const analyzePlan = async sql => {
  const plan = await readRows(`EXPLAIN ${sql}`);
  const pages = await rootPages();
  const scratch = new Set(plan.filter(op => SCRATCH_CURSOR_OPCODES.has(op.opcode)).map(op => Number(op.p1)));
  // cursor -> the table or index it reads, with that one's column names.
  const cursors = new Map();
  const tables = new Set();
  for (const op of plan) {
    if (WRITE_OPCODES.has(op.opcode)) throw new Error('Only read-only queries are allowed.');
    if (CURSOR_WRITE_OPCODES.has(op.opcode) && !scratch.has(Number(op.p1))) {
      throw new Error('Only read-only queries are allowed.');
    }
    if (op.opcode === 'VOpen') throw new Error('That table cannot be queried.');
    if (op.opcode !== 'OpenRead') continue;
    // p3 is the database: 0 main. Temp or attached databases are not ours.
    const page = Number(op.p3) === 0 ? pages.get(Number(op.p2)) : null;
    if (!page) throw new Error('The query reads a table the assistant cannot see.');
    const table = page.table.toLowerCase();
    tables.add(table);
    cursors.set(Number(op.p1), { table, columns: await columnNames(page) });
  }
  // Every column the statement reads, wherever it is used: a column used
  // only in WHERE still gives its value away.
  const columns = new Map();
  for (const op of plan) {
    if (op.opcode !== 'Column') continue;
    const cursor = cursors.get(Number(op.p1));
    const column = cursor?.columns[Number(op.p2)];
    if (!column) continue;
    if (!columns.has(cursor.table)) columns.set(cursor.table, new Set());
    columns.get(cursor.table).add(column);
  }
  return { tables, columns };
};

const trimValue = value => {
  if (typeof value !== 'string' || value.length <= MAX_VALUE_LENGTH) return value;
  return `${value.slice(0, MAX_VALUE_LENGTH)}… (${value.length} chars)`;
};

// Tool: query_local_data { sql, params?, limit? }
// Returns { columns, rows, row_count, truncated, tables }.
export const queryLocalData = async ({ sql, params, limit } = {}) => {
  const lexical = lexicalCheck(sql);
  if (lexical) throw new Error(lexical);
  const statement = sql.trim().replace(/;\s*$/, '');
  const bind = Array.isArray(params) ? params.slice(0, 50) : [];

  const { tables, columns } = await analyzePlan(statement);
  for (const table of tables) {
    if (isTableHidden(table)) throw new Error(`"${table}" is not available to the assistant.`);
    if (!canViewTable(table)) throw new Error(`This user may not view "${table}".`);
    const deniedHere = deniedColumnsFor(table);
    for (const column of columns.get(table) || []) {
      if (isColumnHidden(column)) throw new Error(`"${table}.${column}" is not available to the assistant.`);
      if (deniedHere.has(column)) {
        throw new Error(`This user may not view "${table}.${column}". Name the columns you need instead of *.`);
      }
    }
  }

  const cap = Math.min(Math.max(Number(limit) || DEFAULT_ROW_LIMIT, 1), MAX_ROW_LIMIT);
  // One row past the cap says whether there was more.
  const rows = await readRows(`SELECT * FROM (${statement}) LIMIT ${cap + 1}`, bind);
  const truncated = rows.length > cap;
  const kept = rows.slice(0, cap).map(row => {
    const out = {};
    Object.keys(row).forEach(key => {
      const lower = key.toLowerCase();
      // A second line behind the plan check, for credentials only: matched by
      // name, so it cannot tell tables apart.
      if (isColumnHidden(lower)) return;
      out[key] = trimValue(row[key]);
    });
    return out;
  });

  // Keep the result inside what the server forwards to the model.
  let result = kept;
  while (result.length > 1 && JSON.stringify(result).length > MAX_RESULT_CHARS) {
    result = result.slice(0, Math.ceil(result.length / 2));
  }
  return {
    columns: result.length ? Object.keys(result[0]) : [],
    rows: result,
    row_count: result.length,
    truncated: truncated || result.length < kept.length,
    tables: [...tables],
  };
};

// Tool: describe_local_schema { tables? }
// Every table this user may read, with its columns and types. `tables` narrows
// it to some of them (the full list is long).
export const describeLocalSchema = async ({ tables: only } = {}) => {
  const wanted = Array.isArray(only) && only.length
    ? new Set(only.map(t => String(t).toLowerCase()))
    : null;
  const all = await readRows(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
  );
  const visible = all
    .map(r => String(r.name))
    .filter(name => !isTableHidden(name.toLowerCase()) && canViewTable(name.toLowerCase()))
    .filter(name => !wanted || wanted.has(name.toLowerCase()));

  const out = [];
  for (const name of visible) {
    // Table names come from sqlite_master, never from the AI, so they can be
    // quoted into the PRAGMA safely.
    const cols = await readRows(`PRAGMA table_info("${name.replace(/"/g, '""')}")`);
    const denied = deniedColumnsFor(name.toLowerCase());
    out.push({
      table: name,
      columns: cols
        .filter(c => !denied.has(String(c.name).toLowerCase()) && !isColumnHidden(String(c.name).toLowerCase()))
        .map(c => `${c.name} ${c.type || ''}${c.pk ? ' PK' : ''}`.trim()),
    });
  }
  return { tables: out };
};
