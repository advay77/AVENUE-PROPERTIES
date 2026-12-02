/**
 * Admin login: email + password from environment variables, then a signed,
 * http-only session cookie. Uses Web Crypto so it also runs in middleware.
 *
 *   ADMIN_EMAIL     login email
 *   ADMIN_PASSWORD  login password (8+ characters)
 *
 * Locally they live in app-next/.env (git-ignored, never committed).
 * On Vercel add the same two in Settings → Environment Variables.
 */
export const SESSION_COOKIE = "av_admin";
export const SESSION_DAYS = 7;

const enc = new TextEncoder();
const hex = (buf: ArrayBuffer) => Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");

export function adminEmail() {
  return (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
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
  if (!adminEmail() || !process.env.ADMIN_PASSWORD) return "Admin login is not set up. Add ADMIN_EMAIL and ADMIN_PASSWORD (in .env locally, or Vercel → Settings → Environment Variables), then restart / redeploy.";
  if (process.env.ADMIN_PASSWORD.length < 8) return "ADMIN_PASSWORD must be at least 8 characters.";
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

export async function credentialsMatch(email: string, password: string) {
  if (!adminConfigured()) return false;
  const emailOk = safeEqual(email.trim().toLowerCase(), adminEmail());
  // Compare digests so timing does not leak the password length.
  const pwOk = safeEqual(await hmac("pw:" + password), await hmac("pw:" + (process.env.ADMIN_PASSWORD || "")));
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
