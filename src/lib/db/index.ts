import { drizzle, type DrizzleD1Database } from 'drizzle-orm/d1';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import * as schema from './schema';

export type Db = DrizzleD1Database<typeof schema>;

/**
 * better-sqlite3-shaped async adapter over the D1 binding, so the existing
 * `prepare(...).get/.all/.run(...)` call sites only need `await`.
 */
export interface SqliteAdapter {
  prepare(query: string): {
    get: <T = any>(...params: any[]) => Promise<T | null>;
    all: <T = any>(...params: any[]) => Promise<T[]>;
    run: (...params: any[]) => Promise<{ success: boolean; meta: { changes: number; last_row_id: number } }>;
  };
  batch(statements: { sql: string; params: any[] }[]): Promise<any[]>;
}

function adaptD1(d1: D1Database): SqliteAdapter {
  return {
    prepare(query: string) {
      return {
        get: async <T = any>(...params: any[]) =>
          (await d1.prepare(query).bind(...params).first()) as T | null,
        all: async <T = any>(...params: any[]) =>
          (await d1.prepare(query).bind(...params).all()).results as T[],
        run: async (...params: any[]) => {
          const r = await d1.prepare(query).bind(...params).run();
          return { success: r.success, meta: { changes: r.meta.changes, last_row_id: r.meta.last_row_id } };
        },
      };
    },
    async batch(statements: { sql: string; params: any[] }[]) {
      const stmts = statements.map((s) => d1.prepare(s.sql).bind(...s.params));
      return d1.batch(stmts);
    },
  };
}

function getD1(): D1Database {
  const { env } = getCloudflareContext();
  return (env as unknown as { DB: D1Database }).DB;
}

/**
 * Returns a Drizzle instance bound to the Cloudflare D1 database for the
 * current request. Uses the (sync) Cloudflare context, which is available
 * inside route handlers, server components and server actions.
 */
export function getDb(): Db {
  return drizzle(getD1(), { schema });
}

export function getSqlite(): SqliteAdapter {
  return adaptD1(getD1());
}

/**
 * Request-scoped `db` proxy. Property access lazily resolves the Cloudflare
 * context and forwards to a per-call Drizzle instance, so existing call sites
 * (`db.select()...`, `(db as any).$client.prepare(...)`) keep working inside
 * request handlers. Every execution method is async on D1.
 */
export const db: Db = new Proxy({} as Db, {
  get(_target, prop, _receiver) {
    if (prop === '$client') {
      return getSqlite();
    }
    const instance = getDb() as any;
    const value = instance[prop];
    return typeof value === 'function' ? value.bind(instance) : value;
  },
});

export { schema };
