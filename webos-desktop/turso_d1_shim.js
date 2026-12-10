import { createClient } from "@libsql/client/web";

let cachedClient = null;
let cachedUrl = null;

function getClient(env) {
  if (!cachedClient || cachedUrl !== env.TURSO_DB_URL) {
    cachedClient = createClient({
      url: env.TURSO_DB_URL,
      authToken: env.TURSO_AUTH_TOKEN,
    });
    cachedUrl = env.TURSO_DB_URL;
  }
  return cachedClient;
}

function cleanArgs(args) {
  return args.map((a) => (a === undefined ? null : a));
}

function rowToObject(rs, row) {
  const obj = {};
  for (let i = 0; i < rs.columns.length; i++) obj[rs.columns[i]] = row[i];
  return obj;
}

function toD1Result(rs) {
  const rows = rs.rows || [];
  return {
    results: rows.map((row) => rowToObject(rs, row)),
    success: true,
    meta: {
      changes: rs.rowsAffected ?? 0,
      last_rowid:
        rs.lastInsertRowid !== undefined
          ? Number(rs.lastInsertRowid)
          : undefined,
      duration: 0,
      size_after: 0,
      served_by: "turso",
      internal_stats: {},
    },
  };
}

function makeStatement(client, sql, args) {
  return {
    sql,
    args,
    bind(...bindArgs) {
      return makeStatement(client, sql, cleanArgs(bindArgs));
    },
    async run() {
      const rs = await client.execute({ sql, args });
      return toD1Result(rs);
    },
    async all() {
      const rs = await client.execute({ sql, args });
      return toD1Result(rs);
    },
    async first() {
      const rs = await client.execute({ sql, args });
      const row = rs.rows && rs.rows[0];
      return row ? rowToObject(rs, row) : null;
    },
  };
}

export function tursoEnv(env) {
  const client = getClient(env);
  return {
    ...env,
    DB: {
      prepare: (sql) => makeStatement(client, sql, []),
      batch: async (statements) => {
        const stmts = statements.map((s) => ({ sql: s.sql, args: s.args }));
        const results = await client.batch(stmts, "write");
        return results.map(toD1Result);
      },
    },
  };
}
