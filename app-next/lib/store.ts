import "server-only";
import { promises as fs } from "fs";
import path from "path";
import { UserError } from "./errors";

/**
 * Tiny key-value store used by the admin panel.
 *
 * Production: Upstash Redis over its REST API (connect "Upstash for Redis" from
 * Vercel → Storage; it adds KV_REST_API_URL / KV_REST_API_TOKEN automatically).
 * Local dev without those variables: a JSON file in .data/ so everything can be tested.
 */

const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "";
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || "";

export type StoreStatus = "redis" | "file" | "none";

export function storeStatus(): StoreStatus {
  if (URL_ && TOKEN) return "redis";
  return process.env.VERCEL ? "none" : "file";
}

// ---------- Redis (Upstash REST) ----------
async function redis(cmds: (string | number)[][]): Promise<unknown[]> {
  const res = await fetch(URL_.replace(/\/$/, "") + "/pipeline", {
    method: "POST",
    headers: { Authorization: "Bearer " + TOKEN, "Content-Type": "application/json" },
    body: JSON.stringify(cmds.map((c) => c.map(String))),
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error("Store error " + res.status);
  const out = (await res.json()) as { result?: unknown; error?: string }[];
  return out.map((r) => {
    if (r.error) throw new Error(r.error);
    return r.result;
  });
}

// ---------- Local file fallback ----------
type FileData = { kv: Record<string, string>; hash: Record<string, Record<string, string>>; list: Record<string, string[]> };
const FILE = path.join(process.cwd(), ".data", "store.json");
let chain: Promise<unknown> = Promise.resolve();

async function readFile(): Promise<FileData> {
  try {
    return JSON.parse(await fs.readFile(FILE, "utf8")) as FileData;
  } catch {
    return { kv: {}, hash: {}, list: {} };
  }
}

function withFile<T>(fn: (d: FileData) => T | Promise<T>, write: boolean): Promise<T> {
  const run = chain.then(async () => {
    const data = await readFile();
    const result = await fn(data);
    if (write) {
      await fs.mkdir(path.dirname(FILE), { recursive: true });
      await fs.writeFile(FILE, JSON.stringify(data));
    }
    return result;
  });
  chain = run.catch(() => undefined);
  return run;
}

function unavailable(): never {
  throw new UserError("The database is not connected yet. Connect Upstash Redis in Vercel → Storage.");
}

// ---------- Public API ----------
export async function getJSON<T>(key: string): Promise<T | null> {
  const mode = storeStatus();
  if (mode === "none") return null;
  try {
    const raw = mode === "redis" ? ((await redis([["GET", key]]))[0] as string | null) : await withFile((d) => d.kv[key] ?? null, false);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export async function setJSON(key: string, value: unknown) {
  const mode = storeStatus();
  if (mode === "none") unavailable();
  const raw = JSON.stringify(value);
  if (mode === "redis") await redis([["SET", key, raw]]);
  else await withFile((d) => void (d.kv[key] = raw), true);
}

export async function del(key: string) {
  const mode = storeStatus();
  if (mode === "none") unavailable();
  if (mode === "redis") await redis([["DEL", key]]);
  else await withFile((d) => void (delete d.kv[key], delete d.hash[key], delete d.list[key]), true);
}

export async function hset(key: string, field: string, value: unknown) {
  const mode = storeStatus();
  if (mode === "none") unavailable();
  const raw = JSON.stringify(value);
  if (mode === "redis") await redis([["HSET", key, field, raw]]);
  else await withFile((d) => void ((d.hash[key] ||= {})[field] = raw), true);
}

export async function hdel(key: string, field: string) {
  const mode = storeStatus();
  if (mode === "none") unavailable();
  if (mode === "redis") await redis([["HDEL", key, field]]);
  else await withFile((d) => void delete (d.hash[key] || {})[field], true);
}

export async function hgetallJSON<T>(key: string): Promise<T[]> {
  const mode = storeStatus();
  if (mode === "none") return [];
  try {
    let map: Record<string, string> = {};
    if (mode === "redis") {
      const flat = ((await redis([["HGETALL", key]]))[0] as string[] | null) || [];
      for (let i = 0; i < flat.length; i += 2) map[flat[i]] = flat[i + 1];
    } else map = await withFile((d) => ({ ...(d.hash[key] || {}) }), false);
    return Object.values(map).map((v) => JSON.parse(v) as T);
  } catch {
    return [];
  }
}

/** Raw counters: HINCRBY for several fields at once, plus an expiry in seconds. */
export async function incrMany(key: string, fields: string[], ttlSeconds: number) {
  const mode = storeStatus();
  if (mode === "none" || !fields.length) return;
  if (mode === "redis") {
    await redis([...fields.map((f) => ["HINCRBY", key, f, 1]), ["EXPIRE", key, ttlSeconds]]);
  } else {
    await withFile((d) => {
      const h = (d.hash[key] ||= {});
      fields.forEach((f) => (h[f] = String(Number(h[f] || 0) + 1)));
    }, true);
  }
}

export async function hgetallRaw(keys: string[]): Promise<Record<string, Record<string, number>>> {
  const mode = storeStatus();
  const out: Record<string, Record<string, number>> = {};
  if (mode === "none" || !keys.length) return out;
  try {
    if (mode === "redis") {
      const res = (await redis(keys.map((k) => ["HGETALL", k]))) as (string[] | null)[];
      res.forEach((flat, i) => {
        const m: Record<string, number> = {};
        for (let j = 0; flat && j < flat.length; j += 2) m[flat[j]] = Number(flat[j + 1]);
        out[keys[i]] = m;
      });
    } else {
      await withFile((d) => {
        keys.forEach((k) => {
          const m: Record<string, number> = {};
          Object.entries(d.hash[k] || {}).forEach(([f, v]) => (m[f] = Number(v)));
          out[k] = m;
        });
      }, false);
    }
  } catch {
    /* empty stats */
  }
  return out;
}

/** Push to the front of a capped list. */
export async function pushCapped(key: string, value: unknown, max: number) {
  const mode = storeStatus();
  if (mode === "none") return;
  const raw = JSON.stringify(value);
  if (mode === "redis") await redis([["LPUSH", key, raw], ["LTRIM", key, 0, max - 1]]);
  else await withFile((d) => void (d.list[key] = [raw, ...(d.list[key] || [])].slice(0, max)), true);
}

export async function listJSON<T>(key: string, max: number): Promise<T[]> {
  const mode = storeStatus();
  if (mode === "none") return [];
  try {
    const raw = mode === "redis" ? (((await redis([["LRANGE", key, 0, max - 1]]))[0] as string[]) || []) : await withFile((d) => (d.list[key] || []).slice(0, max), false);
    return raw.map((r) => JSON.parse(r) as T);
  } catch {
    return [];
  }
}

/**
 * Fixed-window rate limit shared by all server instances (Upstash), with an
 * in-memory fallback when no database is connected. Returns true when allowed.
 */
const memHits = new Map<string, { n: number; until: number }>();
export async function rateLimit(key: string, limit: number, windowSeconds: number): Promise<boolean> {
  const k = "rl:" + key;
  if (storeStatus() === "redis") {
    try {
      const [n] = (await redis([["INCR", k], ["EXPIRE", k, windowSeconds, "NX"]])) as number[];
      return Number(n) <= limit;
    } catch {
      /* fall back to memory if the database hiccups */
    }
  }
  const now = Date.now();
  const cur = memHits.get(k);
  if (!cur || cur.until < now) {
    memHits.set(k, { n: 1, until: now + windowSeconds * 1000 });
    if (memHits.size > 5000) memHits.clear();
    return true;
  }
  cur.n += 1;
  return cur.n <= limit;
}
