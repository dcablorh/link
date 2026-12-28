import { existsSync, readFileSync } from "node:fs";
import { dirname, isAbsolute, resolve } from "node:path";
import { INITIAL_SCHEMA_SQL } from "./schema.js";

export interface QueryResult<T = Record<string, unknown>> {
  rows: T[];
}

export interface Db {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<QueryResult<T>>;
  exec(sql: string): Promise<void>;
  transaction<T>(fn: (tx: Db) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

type Numeric = string | number | bigint;

/** Normalize Postgres numeric/bigint columns to bigint. */
export function num(value: unknown): bigint {
  if (typeof value === "bigint") return value;
  if (typeof value === "number") return BigInt(Math.trunc(value));
  if (typeof value === "string" && value.length > 0) return BigInt(value.split(".")[0]!);
  if (value === null || value === undefined) return 0n;
  throw new RangeError(`Cannot convert ${String(value)} to bigint`);
}

export function optNum(value: unknown): bigint | null {
  if (value === null || value === undefined) return null;
  return num(value);
}

export function bool(value: unknown): boolean {
  return value === true || value === "t" || value === "true" || value === 1 || value === "1";
}

/** Parse a JSONB column regardless of driver. */
export function json<T = unknown>(value: unknown): T | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "string") {
    try {
      return JSON.parse(value) as T;
    } catch {
      return null;
    }
  }
  return value as T;
}

export function toParam(value: bigint | Numeric): string {
  return value.toString();
}

async function createPgDb(connectionString: string): Promise<Db> {
  const { Pool } = await import("pg");
  const pool = new Pool({ connectionString, max: 10 });
  const wrap = (runner: { query: (sql: string, params?: unknown[]) => Promise<{ rows: unknown[] }> }): Db => ({
    async query<T>(sql: string, params?: unknown[]) {
      const result = await runner.query(sql, params);
      return { rows: result.rows as T[] };
    },
    async exec(sql: string) {
      await runner.query(sql);
    },
    async transaction<T>(fn: (tx: Db) => Promise<T>): Promise<T> {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const tx = wrap(client);
        const result = await fn(tx);
        await client.query("COMMIT");
        return result;
      } catch (err) {
        await client.query("ROLLBACK").catch(() => undefined);
        throw err;
      } finally {
        client.release();
      }
    },
    async close() {
      await pool.end();
    },
  });
  // Validate connectivity eagerly.
  await pool.query("select 1");
  return wrap(pool);
}

async function createPgliteDb(dir: string): Promise<Db> {
  const { PGlite } = await import("@electric-sql/pglite");
  const pg = new PGlite(dir);
  await pg.waitReady;
  // PGlite uses one in-process connection. Serialize transactions so two
  // concurrent callers cannot interleave statements on the same session.
  let txQueue: Promise<unknown> = Promise.resolve();

  const base: Db = {
    async query<T>(sql: string, params?: unknown[]) {
      const result = await pg.query<T>(sql, params as unknown[]);
      return { rows: result.rows };
    },
    async exec(sql: string) {
      await pg.exec(sql);
    },
    async transaction<T>(fn: (tx: Db) => Promise<T>): Promise<T> {
      const run = async (): Promise<T> =>
        pg.transaction(async (t) => {
          const txDb: Db = {
            async query<U>(sql: string, params?: unknown[]) {
              const result = await t.query<U>(sql, params as unknown[]);
              return { rows: result.rows };
            },
            async exec(sql: string) {
              await t.exec(sql);
            },
            transaction: (inner) => inner(txDb),
            close: async () => undefined,
          };
          return fn(txDb);
        });
      const next = txQueue.then(run, run);
      txQueue = next.catch(() => undefined);
      return next;
    },
    async close() {
      await pg.close();
    },
  };
  return base;
}

interface GlobalWithDb {
  __sottolinkDb?: Promise<Db>;
}

export interface DbOptions {
  databaseUrl?: string;
  pgliteDir?: string;
  fresh?: boolean;
}

/** Nearest workspace root so a relative PGlite path is shared by every package. */
function workspaceRoot(start: string): string {
  let dir = resolve(start);
  for (;;) {
    if (existsSync(resolve(dir, "pnpm-workspace.yaml"))) return dir;
    const parent = dirname(dir);
    if (parent === dir) return resolve(start);
    dir = parent;
  }
}

function resolvePgliteDir(configured: string): string {
  // PGlite also accepts URL-style targets such as memory:// or idb://.
  if (configured.includes("://") || isAbsolute(configured)) return configured;
  return resolve(workspaceRoot(process.cwd()), configured);
}

function resolveDbOptions(options: DbOptions = {}): { databaseUrl?: string; pgliteDir: string } {
  return {
    databaseUrl: options.databaseUrl ?? process.env.DATABASE_URL ?? undefined,
    pgliteDir: options.pgliteDir
      ? resolvePgliteDir(options.pgliteDir)
      : process.env.VERCEL
        ? "/tmp/.pglite"
        : resolvePgliteDir(process.env.PGLITE_DIR ?? ".pglite")
  };
}

/** Create a fresh database handle (tests and worker call this once). */
export async function createDb(options: DbOptions = {}): Promise<Db> {
  const { databaseUrl, pgliteDir } = resolveDbOptions(options);
  const db = databaseUrl ? await createPgDb(databaseUrl) : await createPgliteDb(pgliteDir);
  return db;
}

/** Process-wide singleton for Next.js route handlers. */
export async function getDb(): Promise<Db> {
  const g = globalThis as GlobalWithDb;
  if (!g.__sottolinkDb) {
    g.__sottolinkDb = (async () => {
      const db = await createDb();
      const hasSchema = await db
        .query<{ reg: string | null }>("select to_regclass('public.invoices') as reg")
        .then((r) => Boolean(r.rows[0]?.reg))
        .catch(() => false);
      if (!hasSchema) {
        await migrate(db);
      }
      if (process.env.AUTO_SEED === "true") {
        const existing = await db.query("select 1 from users limit 1");
        if (existing.rows.length === 0) {
          const { seed } = await import("./seed.js");
          await seed(db);
        }
      }
      return db;
    })().catch((err) => {
      g.__sottolinkDb = undefined;
      throw err;
    });
  }
  return g.__sottolinkDb;
}

export async function resetDbSingleton(): Promise<void> {
  const g = globalThis as GlobalWithDb;
  if (g.__sottolinkDb) {
    try {
      const db = await g.__sottolinkDb;
      await db.close();
    } catch {
      // ignore
    }
    g.__sottolinkDb = undefined;
  }
}

/** Runs the idempotent schema migration. */
export async function migrate(db: Db): Promise<void> {
  await db.exec(INITIAL_SCHEMA_SQL);
}

export function readMigrationFile(name = "0001_init.sql"): string {
  return readFileSync(resolve(process.cwd(), "packages/db/migrations", name), "utf8");
}
