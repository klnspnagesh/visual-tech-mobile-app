import {
  createSqliteAdapter,
  classifySqlStatement,
} from '@rozenite/sqlite-plugin';
import db from './SqliteMainDb';

const executeSqlAsync = (sql, params = []) =>
  new Promise((resolve, reject) => {
    db.executeSql(
      sql,
      params,
      (result) => resolve(result),
      (error) => reject(error),
    );
  });

const normalizeResultSet = (resultSet) => {
  const rs = Array.isArray(resultSet) ? resultSet[0] : resultSet;
  const rows = [];
  const columns = [];
  const rowsLen = rs?.rows?.length ?? 0;
  for (let r = 0; r < rowsLen; r++) {
    const item = rs.rows.item(r);
    rows.push(item);
    if (r === 0) {
      for (const key of Object.keys(item)) columns.push(key);
    }
  }
  return {
    rows,
    columns,
    rowsAffected: typeof rs?.rowsAffected === 'number' ? rs.rowsAffected : null,
    insertId: typeof rs?.insertId === 'number' ? rs.insertId : null,
  };
};

export const rozeniteSqliteAdapter = createSqliteAdapter({
  adapterName: 'react-native-sqlite-storage',
  databases: {
    main: {
      name: '9packapp.db',
      executeStatements: async (statements) => {
        const results = [];
        for (let i = 0; i < statements.length; i++) {
          const { sql, params } = statements[i];
          const start = Date.now();
          try {
            const raw = await executeSqlAsync(sql, params || []);
            const { rows, columns, rowsAffected, insertId } =
              normalizeResultSet(raw);
            results.push({
              rows,
              columns,
              metadata: {
                statementType: classifySqlStatement(sql),
                rowCount: rows.length,
                changes: rowsAffected,
                lastInsertRowId: insertId,
                durationMs: Date.now() - start,
              },
            });
          } catch (err) {
            const message = err?.message || String(err);
            const wrapped = new Error(message);
            wrapped.completedResults = results;
            wrapped.failedStatementIndex = i;
            throw wrapped;
          }
        }
        return results;
      },
    },
  },
});
