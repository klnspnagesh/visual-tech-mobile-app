/* eslint-env jest */

// The AI assistant's local data access (src/components/AiTroubleshoot/tools):
// read only, and only the tables and columns this user may see.
//
// The app's db is backed here by real SQLite (node:sqlite), because the guard
// relies on SQLite's own EXPLAIN output to see which tables a query reads and
// whether it writes. node:sqlite needs Node 22.13+, or --experimental-sqlite
// before that:  NODE_OPTIONS=--experimental-sqlite npx jest ai-local-data

let sqlite = null;
try {
  sqlite = require('node:sqlite');
} catch {
  sqlite = null;
}

const mockGranted = new Set();
jest.mock('../src/utils/rolePermissions', () => ({
  getRolePermission: key => mockGranted.has(key),
}));

// The database adapter's read-only check (READ_ONLY_REGEX in src/sqlDatabase/SqliteStorageCompat.js).
const READ_ONLY_REGEX = /^(\s|;)*(?:alter|create|delete|drop|insert|reindex|replace|update)/i;
const mockDb = { database: null };
jest.mock('../src/sqlDatabase/SqliteMainDb', () => ({
  __esModule: true,
  default: {
    // Modules pulled in through globalStore (e.g. DbRegistryCart) create their
    // tables with a write transaction at import time. Not under test: no-ops.
    transaction: () => {},
    executeSql: () => {},
    readTransaction: (fn, onError) => {
      const tx = {
        executeSql: (sql, params, ok, fail) => {
          try {
            if (READ_ONLY_REGEX.test(sql)) throw new Error('invalid sql for a read-only transaction');
            const rows = mockDb.database.prepare(sql).all(...(params || []));
            ok(tx, { rows: { length: rows.length, item: i => ({ ...rows[i] }) } });
          } catch (e) {
            if (fail) fail(tx, e);
            else onError?.(e);
          }
        },
      };
      fn(tx);
    },
  },
}));

// The actions pull in the notes service and its native modules; the read tools
// are what is under test here.
jest.mock('../src/components/AiTroubleshoot/tools/actions', () => ({ ACTIONS: {} }));

const { queryLocalData, describeLocalSchema } = require('../src/components/AiTroubleshoot/tools/localData');
const { AI_DATA_PERMISSION } = require('../src/components/AiTroubleshoot/tools/localDataPolicy');
const { runReadTool } = require('../src/components/AiTroubleshoot/tools');
const { findConversationWorkOrders } = require('../src/components/AiTroubleshoot/tools/conversationWorkOrders');

const describeWithSqlite = sqlite ? describe : describe.skip;

describeWithSqlite('AI local data tools', () => {
  beforeEach(() => {
    mockDb.database = new sqlite.DatabaseSync(':memory:');
    mockDb.database.exec(`
      CREATE TABLE work_order (work_order_id REAL, name TEXT, description TEXT, bill_comment TEXT, customer_id INTEGER);
      CREATE TABLE customer (customer_id INTEGER, name TEXT);
      CREATE TABLE user (user_name TEXT, password TEXT);
      CREATE TABLE Transactions (transaction_id INTEGER, transaction_data TEXT);
      CREATE TABLE technician (technician_code TEXT, name TEXT, password TEXT);
      CREATE VIEW wo_view AS SELECT * FROM work_order;
      INSERT INTO work_order VALUES (401714.0, 'WINE, CAROLYN', 'no heat', 'bill text', 7);
      INSERT INTO customer VALUES (7, 'WINE, CAROLYN');
      INSERT INTO user VALUES ('tech', 'secret');
      INSERT INTO technician VALUES ('Dennis24422', 'Dennis', 'pw');
    `);
    mockGranted.clear();
    [
      AI_DATA_PERMISSION,
      'workOrders.details.view',
      'customers.details.view',
      'workOrders.details.fields.description.view',
    ].forEach(k => mockGranted.add(k));
  });

  test('reads rows, joins and REAL ids', async () => {
    mockGranted.add('customers.details.fields.name.view');
    const out = await queryLocalData({
      sql:
        'SELECT w.name, c.name AS customer FROM work_order w JOIN customer c ON c.customer_id = w.customer_id ' +
        'WHERE CAST(w.work_order_id AS INTEGER) = ?',
      params: [401714],
    });
    expect(out.rows).toEqual([{ name: 'WINE, CAROLYN', customer: 'WINE, CAROLYN' }]);
    expect(out.tables.sort()).toEqual(['customer', 'work_order']);
  });

  test('a table with no screen permission of its own needs only the assistant permission', async () => {
    const out = await queryLocalData({ sql: "SELECT name FROM technician WHERE technician_code = 'Dennis24422'" });
    expect(out.rows).toEqual([{ name: 'Dennis' }]);
  });

  test.each([
    ['DELETE FROM work_order'],
    ['UPDATE work_order SET name = 1'],
    ['DROP TABLE work_order'],
    ['CREATE TABLE x (a)'],
    ["ATTACH DATABASE 'x.db' AS x"],
    ['PRAGMA table_info(work_order)'],
    ['SELECT 1; DELETE FROM work_order'],
    ['WITH a AS (SELECT 1) DELETE FROM work_order'],
    ['SELECT * FROM sqlite_master'],
    ['SELECT * FROM pragma_table_info(\'user\')'],
  ])('refuses %s', async sql => {
    await expect(queryLocalData({ sql })).rejects.toThrow();
    expect(mockDb.database.prepare('SELECT COUNT(*) n FROM work_order').get().n).toBe(1);
  });

  test('words inside string values are not mistaken for SQL', async () => {
    const out = await queryLocalData({ sql: "SELECT name FROM work_order WHERE description != 'please delete this'" });
    expect(out.row_count).toBe(1);
  });

  test('hidden tables are refused, even through a quoted name', async () => {
    await expect(queryLocalData({ sql: 'SELECT * FROM user' })).rejects.toThrow(/not available/);
    await expect(queryLocalData({ sql: 'SELECT * FROM "Transactions"' })).rejects.toThrow(/not available/);
  });

  test('hidden columns are refused, whether named, brought by * or only filtered on', async () => {
    await expect(queryLocalData({ sql: 'SELECT password FROM technician' })).rejects.toThrow(/not available/);
    await expect(queryLocalData({ sql: 'SELECT * FROM technician' })).rejects.toThrow(/technician\.password/);
    await expect(
      queryLocalData({ sql: "SELECT name FROM technician t WHERE t.\"PassWord\" = 'pw'" }),
    ).rejects.toThrow(/not available/);
    const out = await queryLocalData({ sql: 'SELECT technician_code, name FROM technician' });
    expect(out.columns).toEqual(['technician_code', 'name']);
  });

  test('a table the user may not view is refused through an alias, a view and a subquery', async () => {
    mockGranted.delete('customers.details.view');
    await expect(queryLocalData({ sql: 'SELECT x.name FROM customer x' })).rejects.toThrow(/may not view "customer"/);
    await expect(
      queryLocalData({ sql: 'SELECT name FROM work_order WHERE customer_id IN (SELECT customer_id FROM customer)' }),
    ).rejects.toThrow(/may not view "customer"/);
    mockGranted.delete('workOrders.details.view');
    await expect(queryLocalData({ sql: 'SELECT name FROM wo_view' })).rejects.toThrow(/may not view "work_order"/);
  });

  test('a column without its field permission is refused however it is read', async () => {
    await expect(queryLocalData({ sql: 'SELECT bill_comment FROM work_order' })).rejects.toThrow(/bill_comment/);
    await expect(queryLocalData({ sql: 'SELECT b.bill_comment AS x FROM work_order b' })).rejects.toThrow(/bill_comment/);
    await expect(queryLocalData({ sql: 'SELECT * FROM work_order' })).rejects.toThrow(/Name the columns/);
    // Used only to filter, it would still give its value away.
    await expect(
      queryLocalData({ sql: "SELECT name FROM work_order WHERE bill_comment LIKE 'b%'" }),
    ).rejects.toThrow(/bill_comment/);
    const out = await queryLocalData({ sql: 'SELECT name, description FROM work_order' });
    expect(out.columns).toEqual(['name', 'description']);
  });

  test('a denied column is checked on its own table only', async () => {
    // customer.name is denied (no customers.details.fields.name.view);
    // work_order.name is not.
    const out = await queryLocalData({
      sql: 'SELECT w.name FROM work_order w JOIN customer c ON c.customer_id = w.customer_id',
    });
    expect(out.rows).toEqual([{ name: 'WINE, CAROLYN' }]);
    await expect(
      queryLocalData({ sql: 'SELECT c.name FROM work_order w JOIN customer c ON c.customer_id = w.customer_id' }),
    ).rejects.toThrow(/customer\.name/);
  });

  test('nothing without the assistant data permission', async () => {
    mockGranted.delete(AI_DATA_PERMISSION);
    await expect(queryLocalData({ sql: 'SELECT name FROM technician' })).rejects.toThrow(/may not view/);
    expect((await describeLocalSchema()).tables).toEqual([]);
  });

  test('rows are capped and the cap is reported', async () => {
    const out = await queryLocalData({
      sql: 'WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 500) SELECT i FROM n',
      limit: 10,
    });
    expect(out.row_count).toBe(10);
    expect(out.truncated).toBe(true);
  });

  test('get_work_order_equipment returns the equipment columns this user may see', async () => {
    mockDb.database.exec(`
      CREATE TABLE work_order_equipment (work_order_id REAL, equipment_id INTEGER);
      CREATE TABLE equipment (equipment_id INTEGER, equipment_type TEXT, serial_number TEXT);
      INSERT INTO work_order_equipment VALUES (401714.0, 1);
      INSERT INTO equipment VALUES (1, 'Furnace', 'SN-1');
    `);
    mockGranted.add('equipment.details.view');
    mockGranted.add('equipment.details.fields.equipment_type.view');
    const result = await runReadTool(
      { id: 'c1', name: 'get_work_order_equipment', arguments: {} },
      { workOrderId: 401714 },
    );
    expect(result.ok).toBe(true);
    expect(result.result.rows).toEqual([{ equipment_id: 1, equipment_type: 'Furnace' }]);

    mockGranted.delete('equipment.details.view');
    const denied = await runReadTool({ id: 'c2', name: 'get_work_order_equipment', arguments: {} }, { workOrderId: 401714 });
    expect(denied.ok).toBe(false);
  });

  test('finds the work order a conversation means from an equipment serial, ignoring made-up numbers', async () => {
    mockDb.database.exec(`
      CREATE TABLE work_order_equipment (work_order_id REAL, equipment_id INTEGER);
      CREATE TABLE equipment (equipment_id INTEGER, equipment_type TEXT, model_number TEXT, serial_number TEXT, location TEXT, note TEXT);
      ALTER TABLE work_order ADD COLUMN interface_number REAL;
      ALTER TABLE work_order ADD COLUMN status TEXT;
      ALTER TABLE work_order ADD COLUMN work_order_date TEXT;
      INSERT INTO work_order (work_order_id, name, interface_number) VALUES (84830.0, 'workorder', 401645.0);
      INSERT INTO work_order_equipment VALUES (84830.0, 38959);
      INSERT INTO equipment VALUES (38959, 'EqpAuto', 'wefe', '4tegrgt', NULL, NULL);
    `);
    const found = await findConversationWorkOrders([
      { role: 'user', content: '4tegrgt find a workorder tht is tied' },
      { role: 'model', content: 'Work order WO-992834 is tied to equipment 4tegrgt.' },
    ]);
    expect(found).toEqual([
      expect.objectContaining({
        workOrderId: '84830',
        interfaceNumber: '401645',
        equipment: expect.objectContaining({ equipment_id: 38959, serial_number: '4tegrgt' }),
      }),
    ]);
    expect(await findConversationWorkOrders([{ role: 'user', content: 'go ahead create it' }])).toEqual([]);
    mockGranted.delete('workOrders.details.view');
    expect(await findConversationWorkOrders([{ role: 'user', content: '4tegrgt' }])).toEqual([]);
  });

  test('an unknown tool or an action is not run as a read', async () => {
    expect((await runReadTool({ id: 'x', name: 'drop_everything' }, {})).ok).toBe(false);
  });

  test('the schema lists only what this user may read', async () => {
    const { tables } = await describeLocalSchema();
    const names = tables.map(t => t.table);
    expect(names).toEqual(expect.arrayContaining(['work_order', 'customer', 'technician']));
    expect(names).not.toContain('user');
    expect(names).not.toContain('Transactions');
    const wo = tables.find(t => t.table === 'work_order');
    expect(wo.columns.join(' ')).not.toMatch(/bill_comment/);
    const tech = tables.find(t => t.table === 'technician');
    expect(tech.columns.join(' ')).not.toMatch(/password/);
  });
});

if (!sqlite) {
  test.skip('AI local data tools need node:sqlite (Node 22.13+, or NODE_OPTIONS=--experimental-sqlite)', () => {});
}
