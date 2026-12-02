/**
 * Admin login. One password (ADMIN_PASSWORD in Vercel env vars) and a signed,
 * http-only session cookie. Uses Web Crypto so it also runs in middleware.
 */
export const SESSION_COOKIE = "av_admin";
export const SESSION_DAYS = 7;

const enc = new TextEncoder();

function secret() {
  return process.env.ADMIN_SESSION_SECRET || "avenue-admin::" + (process.env.ADMIN_PASSWORD || "");
}

export function adminConfigured() {
  return Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.length >= 8);
}

async function hmac(data: string) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret()), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(data));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, "0")).join("");
}

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function passwordMatches(input: string) {
  if (!adminConfigured()) return false;
  // Compare digests so timing does not leak the password length.
  return safeEqual(await hmac("pw:" + input), await hmac("pw:" + (process.env.ADMIN_PASSWORD || "")));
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
