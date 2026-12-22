import fs from "fs";
import path from "path";
import { Pool } from "pg";
import seedData from "@/data/seed-snapshot.json";
import {
  DEFAULT_INCENTIVE_RULES,
  DEFAULT_MONITORING_PROGRAMS,
  DEFAULT_PROGRAM_BERJALAN,
} from "./defaults";
import type { WemPosStore } from "./types";

type StoreKey = keyof WemPosStore;

const ALL_KEYS: StoreKey[] = [
  "meta",
  "salesmen",
  "dmpRows",
  "outletTotals",
  "salesLbpSummary",
  "salesVirSummary",
  "returRows",
  "paretoOutlets",
  "products",
  "targets",
  "promoColumns",
  "programBerjalan",
  "monitoringPrograms",
  "incentiveRules",
  "uploadHistory",
];

function buildInitialStore(): WemPosStore {
  const s = seedData as unknown as Omit<
    WemPosStore,
    "programBerjalan" | "monitoringPrograms" | "incentiveRules"
  >;
  return {
    meta: s.meta,
    salesmen: s.salesmen,
    dmpRows: s.dmpRows,
    outletTotals: s.outletTotals,
    salesLbpSummary: s.salesLbpSummary,
    salesVirSummary: s.salesVirSummary,
    returRows: s.returRows,
    paretoOutlets: s.paretoOutlets ?? [],
    products: s.products,
    targets: s.targets,
    promoColumns: s.promoColumns,
    programBerjalan: DEFAULT_PROGRAM_BERJALAN,
    monitoringPrograms: DEFAULT_MONITORING_PROGRAMS,
    incentiveRules: DEFAULT_INCENTIVE_RULES,
    uploadHistory: s.uploadHistory,
  };
}

function getDatabaseUrl(): string | undefined {
  const u = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  return u && u.trim().length > 0 ? u.trim() : undefined;
}

export function isPostgresMode(): boolean {
  return Boolean(getDatabaseUrl());
}

// Singleton helpers across Next.js hot reloads
const g = globalThis as unknown as {
  __wemposPool?: Pool;
  __wemposPgInit?: Promise<void>;
  __wemposMemCache?: { store: WemPosStore; loadedAt: number };
};

function getPool(): Pool {
  if (!g.__wemposPool) {
    const connectionString = getDatabaseUrl()!;
    g.__wemposPool = new Pool({
      connectionString,
      max: 5,
      ssl:
        connectionString.includes("localhost") ||
        connectionString.includes("127.0.0.1")
          ? undefined
          : { rejectUnauthorized: false },
    });
  }
  return g.__wemposPool;
}

async function ensurePgSchemaAndSeed(): Promise<void> {
  if (!g.__wemposPgInit) {
    g.__wemposPgInit = (async () => {
      const pool = getPool();
      await pool.query(`
        CREATE TABLE IF NOT EXISTS wempos_sections (
          key TEXT PRIMARY KEY,
          value JSONB NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);
      const res = await pool.query(
        `SELECT COUNT(*)::int AS cnt FROM wempos_sections`
      );
      if ((res.rows[0]?.cnt ?? 0) === 0) {
        const init = buildInitialStore();
        const client = await pool.connect();
        try {
          await client.query("BEGIN");
          for (const key of ALL_KEYS) {
            await client.query(
              `INSERT INTO wempos_sections (key, value, updated_at)
               VALUES ($1, $2::jsonb, NOW())
               ON CONFLICT (key) DO NOTHING`,
              [key, JSON.stringify(init[key])]
            );
          }
          await client.query("COMMIT");
        } catch (err) {
          await client.query("ROLLBACK");
          throw err;
        } finally {
          client.release();
        }
      }
    })();
  }
  return g.__wemposPgInit;
}

const LOCAL_FILE = path.join(process.cwd(), ".wempos-data", "store.json");

function readLocalStore(): WemPosStore {
  if (fs.existsSync(LOCAL_FILE)) {
    try {
      const raw = fs.readFileSync(LOCAL_FILE, "utf-8");
      const parsed = JSON.parse(raw) as Partial<WemPosStore>;
      const fallback = buildInitialStore();
      const merged = { ...fallback, ...parsed } as WemPosStore;
      if (!Array.isArray(merged.paretoOutlets) || merged.paretoOutlets.length === 0) {
        merged.paretoOutlets = fallback.paretoOutlets;
      }
      return merged;
    } catch {
      // fall through to re-seed
    }
  }
  const init = buildInitialStore();
  writeLocalStore(init);
  return init;
}

function writeLocalStore(store: WemPosStore): void {
  const dir = path.dirname(LOCAL_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(LOCAL_FILE, JSON.stringify(store), "utf-8");
  g.__wemposMemCache = { store, loadedAt: Date.now() };
}

export async function getStore(): Promise<WemPosStore> {
  if (isPostgresMode()) {
    await ensurePgSchemaAndSeed();
    const pool = getPool();
    const res = await pool.query(`SELECT key, value FROM wempos_sections`);
    const fallback = buildInitialStore();
    const out: Record<string, unknown> = { ...fallback };
    for (const row of res.rows) {
      out[row.key] = row.value;
    }
    return out as unknown as WemPosStore;
  }

  // Local mode with lightweight memory cache (5s TTL)
  if (g.__wemposMemCache && Date.now() - g.__wemposMemCache.loadedAt < 5000) {
    return g.__wemposMemCache.store;
  }
  const store = readLocalStore();
  g.__wemposMemCache = { store, loadedAt: Date.now() };
  return store;
}

export async function getStoreSection<K extends StoreKey>(
  key: K
): Promise<WemPosStore[K]> {
  if (isPostgresMode()) {
    await ensurePgSchemaAndSeed();
    const pool = getPool();
    const res = await pool.query(
      `SELECT value FROM wempos_sections WHERE key = $1`,
      [key]
    );
    if (res.rows[0]) {
      return res.rows[0].value as WemPosStore[K];
    }
    return buildInitialStore()[key];
  }
  const store = await getStore();
  return store[key];
}

export async function updateStoreSections(
  updates: Partial<WemPosStore>
): Promise<void> {
  const entries = Object.entries(updates).filter(
    ([, val]) => val !== undefined
  ) as Array<[StoreKey, WemPosStore[StoreKey]]>;
  if (entries.length === 0) return;

  if (isPostgresMode()) {
    await ensurePgSchemaAndSeed();
    const pool = getPool();
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      for (const [key, value] of entries) {
        await client.query(
          `INSERT INTO wempos_sections (key, value, updated_at)
           VALUES ($1, $2::jsonb, NOW())
           ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
          [key, JSON.stringify(value)]
        );
      }
      await client.query("COMMIT");
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
    return;
  }

  const current = readLocalStore();
  const next = { ...current, ...updates };
  writeLocalStore(next);
}

export async function resetToSeed(): Promise<void> {
  const init = buildInitialStore();
  await updateStoreSections(init);
}
