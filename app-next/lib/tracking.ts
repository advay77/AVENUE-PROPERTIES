import "server-only";
import { hgetallJSON, hgetallRaw, hset, incrMany, listJSON, pushCapped } from "./store";

export type LeadStatus = "new" | "contacted" | "site-visit" | "closed" | "lost";
export const LEAD_STATUSES: [LeadStatus, string][] = [
  ["new", "New"],
  ["contacted", "Contacted"],
  ["site-visit", "Site visit"],
  ["closed", "Closed / deal done"],
  ["lost", "Not interested"],
];

export type Lead = {
  id: string;
  createdAt: number;
  name: string;
  phone: string;
  email: string;
  intent: string;
  budget: string;
  area: string;
  message: string;
  page: string;
  status: LeadStatus;
  notes: string;
};

export type Visit = { at: number; path: string; referrer: string; city: string; region: string; country: string; device: string };

const DAY_TTL = 120 * 86400;

export function istDate(at = Date.now()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date(at));
}

export function referrerLabel(ref: string) {
  if (!ref) return "Direct / typed address";
  try {
    const host = new URL(ref).hostname.replace(/^www\./, "");
    if (/google\./.test(host)) return "Google";
    if (/whatsapp|wa\.me/.test(host)) return "WhatsApp";
    if (/facebook|fb\.|instagram/.test(host)) return "Facebook / Instagram";
    if (/bing|yahoo|duckduckgo/.test(host)) return "Other search";
    return host;
  } catch {
    return "Other";
  }
}

export async function recordVisit(v: Visit) {
  const f = (k: string, val: string) => (val ? [`${k}:${val.slice(0, 80)}`] : []);
  await Promise.all([
    incrMany(`visits:${istDate(v.at)}`, ["total", ...f("page", v.path), ...f("ref", referrerLabel(v.referrer)), ...f("country", v.country), ...f("city", v.city), ...f("device", v.device)], DAY_TTL),
    pushCapped("visits:recent", v, 200),
  ]);
}

export async function recordLead(lead: Omit<Lead, "id" | "createdAt" | "status" | "notes">) {
  const createdAt = Date.now();
  const id = createdAt.toString(36) + Math.random().toString(36).slice(2, 7);
  const full: Lead = { ...lead, id, createdAt, status: "new", notes: "" };
  await hset("leads", id, full);
  return full;
}

export async function getLeads() {
  const all = await hgetallJSON<Lead>("leads");
  return all.sort((a, b) => b.createdAt - a.createdAt);
}

export async function getVisitStats(days = 30) {
  const dates = Array.from({ length: days }, (_, i) => istDate(Date.now() - i * 86400 * 1000));
  const raw = await hgetallRaw(dates.map((d) => `visits:${d}`));
  const daily = dates.map((d) => ({ date: d, total: raw[`visits:${d}`]?.total || 0 })).reverse();
  const sum = (prefix: string) => {
    const out: Record<string, number> = {};
    Object.values(raw).forEach((m) =>
      Object.entries(m).forEach(([k, n]) => {
        if (k.startsWith(prefix + ":")) out[k.slice(prefix.length + 1)] = (out[k.slice(prefix.length + 1)] || 0) + n;
      })
    );
    return Object.entries(out).sort((a, b) => b[1] - a[1]).slice(0, 10);
  };
  return {
    daily,
    today: daily[daily.length - 1]?.total || 0,
    week: daily.slice(-7).reduce((a, d) => a + d.total, 0),
    month: daily.reduce((a, d) => a + d.total, 0),
    pages: sum("page"),
    referrers: sum("ref"),
    countries: sum("country"),
    cities: sum("city"),
    devices: sum("device"),
    recent: await listJSON<Visit>("visits:recent", 50),
  };
}
