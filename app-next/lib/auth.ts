/**
 * Admin login: email + password, then a signed, http-only session cookie.
 * Uses Web Crypto so it also runs in middleware.
 *
 * Built-in login: ADMIN_EMAIL_DEFAULT plus a password that only the owner has.
 * The repo is public, so only a PBKDF2 hash of that (long, random) password is stored here.
 * To change the login, set ADMIN_EMAIL and ADMIN_PASSWORD in Vercel env vars (they override this).
 */
export const SESSION_COOKIE = "av_admin";
export const SESSION_DAYS = 7;

const ADMIN_EMAIL_DEFAULT = "admin@avenueproperties.in";
const DEFAULT_PASSWORD = {
  salt: "579d812e12d72f10aaf5bbcbd2a6dc5c",
  iterations: 310000,
  hash: "9ca3b177f997f4603987eb19acdf4ae273f1c3c44a2230cf5a9982d6a5bdc4e5",
};

const enc = new TextEncoder();
const hex = (buf: ArrayBuffer) => Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");

export function adminEmail() {
  return (process.env.ADMIN_EMAIL || ADMIN_EMAIL_DEFAULT).trim().toLowerCase();
}

/**
 * Key that signs session cookies. It must never come from this (public) file:
 * it uses a secret that only exists on the server — an explicit ADMIN_SESSION_SECRET,
 * the ADMIN_PASSWORD env var, or the database token Vercel adds when Upstash is connected.
 */
function secret() {
  const s =
    process.env.ADMIN_SESSION_SECRET ||
    (process.env.ADMIN_PASSWORD ? "pw:" + process.env.ADMIN_PASSWORD : "") ||
    process.env.KV_REST_API_TOKEN ||
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    "";
  if (s) return "avenue-admin::" + s;
  // Local development only (never on Vercel).
  return process.env.VERCEL ? "" : "avenue-admin::local-dev";
}

/** Why the admin cannot be used yet, or "" when it is ready. */
export function adminSetupProblem() {
  if (process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.length < 8) return "ADMIN_PASSWORD in Vercel must be at least 8 characters.";
  if (!secret()) return "Connect the database first: in Vercel open this project → Storage → Create Database → Upstash for Redis → connect it to this project, then redeploy.";
  return "";
}

export function adminConfigured() {
  return !adminSetupProblem();
}

async function hmac(data: string) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret()), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", key, enc.encode(data)));
}

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function pbkdf2(password: string, saltHex: string, iterations: number) {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const salt = new Uint8Array(saltHex.match(/../g)!.map((h) => parseInt(h, 16)));
  return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, 256));
}

export async function credentialsMatch(email: string, password: string) {
  if (!adminConfigured()) return false;
  const emailOk = safeEqual(email.trim().toLowerCase(), adminEmail());
  let pwOk: boolean;
  if (process.env.ADMIN_PASSWORD) {
    // Compare digests so timing does not leak the password length.
    pwOk = safeEqual(await hmac("pw:" + password), await hmac("pw:" + process.env.ADMIN_PASSWORD));
  } else {
    pwOk = safeEqual(await pbkdf2(password, DEFAULT_PASSWORD.salt, DEFAULT_PASSWORD.iterations), DEFAULT_PASSWORD.hash);
  }
  return emailOk && pwOk;
}

export async function createSession() {
  const expires = Date.now() + SESSION_DAYS * 86400 * 1000;
  return `${expires}.${await hmac("session:" + expires)}`;
}

export async function verifySession(token: string | undefined | null) {
  if (!token || !adminConfigured()) return false;
  const [exp, sig] = token.split(".");
  if (!exp || !sig || !/^\d+$/.test(exp) || Number(exp) < Date.now()) return false;
  return safeEqual(sig, await hmac("session:" + exp));
}
