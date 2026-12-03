"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { alertsConfigured, deliverAlert, setAlertOverrides } from "@/lib/alerts";
import { adminSetupProblem, createSession, credentialsMatch, SESSION_COOKIE, SESSION_DAYS } from "@/lib/auth";
import { formatINR, requireAdmin, slugify } from "@/lib/admin";
import { DEFAULT_SETTINGS, readListings, readSettings, readTestimonials, SITE_TAG, type SiteSettings } from "@/lib/data";
import { GOOGLE_TAG } from "@/lib/google";
import { KIND_LABEL, properties as demoProperties, type Property, type Testimonial } from "@/lib/site";
import { UserError } from "@/lib/errors";
import { del, getJSON, hdel, hgetallJSON, hset, rateLimit, setJSON } from "@/lib/store";
import { LEAD_STATUSES, type Lead, type LeadStatus } from "@/lib/tracking";

const text = (fd: FormData, k: string, max = 300) => String(fd.get(k) ?? "").trim().slice(0, max);
const lines = (fd: FormData, k: string) =>
  text(fd, k, 5000)
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

function back(path: string, msg: string, kind: "ok" | "err" = "ok"): never {
  redirect(`${path}${path.includes("?") ? "&" : "?"}${kind}=${encodeURIComponent(msg)}`);
}

function refreshSite() {
  revalidateTag(SITE_TAG);
  revalidatePath("/", "layout");
}

async function guarded(path: string, fn: () => Promise<void>) {
  try {
    await fn();
  } catch (e) {
    // Only show messages we wrote; never leak internal/database error details.
    back(path, e instanceof UserError ? e.message : "Could not save right now. Please try again in a minute.", "err");
  }
}

// ---------------- Login ----------------
export async function login(_: unknown, fd: FormData) {
  const problem = adminSetupProblem();
  if (problem) return { error: problem };
  const ip = ((await headers()).get("x-forwarded-for") || "local").split(",")[0].trim();
  // 5 tries per IP per 15 min, and 20 per hour in total (stops slow, spread-out guessing).
  const allowed = (await rateLimit("login:ip:" + ip, 5, 15 * 60)) && (await rateLimit("login:all", 20, 60 * 60));
  if (!allowed) return { error: "Too many attempts. Try again in 15 minutes." };
  const email = String(fd.get("email") || "").slice(0, 200);
  const password = String(fd.get("password") || "").slice(0, 200);
  if (!(await credentialsMatch(email, password))) {
    await new Promise((r) => setTimeout(r, 700));
    return { error: "Wrong email or password." };
  }
  (await cookies()).set(SESSION_COOKIE, await createSession(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_DAYS * 86400,
  });
  redirect("/admin");
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/admin/login");
}

// ---------------- Leads ----------------
export async function updateLead(fd: FormData) {
  await requireAdmin();
  const id = text(fd, "id", 40);
  const status = text(fd, "status", 20) as LeadStatus;
  const ret = text(fd, "return", 200) || "/admin/leads";
  await guarded(ret, async () => {
    const all = await hgetallJSON<Lead>("leads");
    const lead = all.find((l) => l.id === id);
    if (!lead) throw new UserError("Lead not found");
    if (LEAD_STATUSES.some(([s]) => s === status)) lead.status = status;
    lead.notes = text(fd, "notes", 2000);
    await hset("leads", id, lead);
  });
  back(ret, "Lead updated");
}

export async function deleteLead(fd: FormData) {
  await requireAdmin();
  const ret = text(fd, "return", 200) || "/admin/leads";
  await guarded(ret, () => hdel("leads", text(fd, "id", 40)));
  back(ret, "Lead deleted");
}

// ---------------- Listings ----------------
export async function importSampleListings() {
  await requireAdmin();
  await guarded("/admin/listings", async () => {
    if (await readListings()) throw new UserError("Listings already exist.");
    await setJSON("listings", demoProperties.map((p) => ({ ...p, demo: false })));
  });
  refreshSite();
  back("/admin/listings", "Sample listings imported. Edit or delete them, and add your real ones.");
}

export async function startEmptyListings() {
  await requireAdmin();
  await guarded("/admin/listings", async () => {
    if (await readListings()) throw new UserError("Listings already exist.");
    await setJSON("listings", []);
  });
  refreshSite();
  back("/admin/listings", "Started with an empty list. Add your first listing.");
}

function buildListing(fd: FormData, existing: Property | undefined, taken: Set<string>): Property {
  const title = text(fd, "title", 120);
  const locality = text(fd, "locality", 60);
  if (!title || !locality) throw new UserError("Title and sector/locality are required.");
  const purpose = text(fd, "purpose") === "rent" ? "rent" : "buy";
  const segment = text(fd, "segment") === "commercial" ? "commercial" : "residential";
  const kind = KIND_LABEL[text(fd, "kind")] ? text(fd, "kind") : "apartment";
  const price = Math.max(0, Math.round(Number(text(fd, "price").replace(/[^\d.]/g, "")) || 0));
  const sqft = Math.max(0, Math.round(Number(text(fd, "sqft").replace(/[^\d.]/g, "")) || 0));
  const bhkRaw = text(fd, "bhk");
  const bhk = bhkRaw ? Math.max(0, Math.round(Number(bhkRaw)) || 0) || null : null;
  const sqftLabel = sqft ? `${sqft.toLocaleString("en-IN")} ${kind === "plot" ? "sq.yd." : "sq.ft."}` : "On request";
  const priceSuffix =
    text(fd, "priceSuffix", 60) ||
    (purpose === "rent" ? "per month" : price && sqft ? `₹${Math.round(price / sqft).toLocaleString("en-IN")} / ${kind === "plot" ? "sq.yd." : "sq.ft."}` : "");
  const status = text(fd, "status", 40) || (purpose === "rent" ? "Available" : "Ready to move");
  const furnishing = text(fd, "furnishing", 40);
  const specs: [string, string][] =
    segment === "commercial"
      ? [["Type", KIND_LABEL[kind]], ["Area", sqftLabel], ["Fit-out", furnishing || "—"]]
      : [["Config", bhk ? `${bhk} BHK` : KIND_LABEL[kind]], ["Area", sqftLabel], [purpose === "rent" ? "Furnishing" : "Status", (purpose === "rent" ? furnishing : status) || "—"]];
  let id = existing?.id || slugify(`${locality} ${title}`);
  if (!existing) {
    const base = id;
    for (let n = 2; taken.has(id); n++) id = `${base}-${n}`;
  }
  return {
    id,
    title,
    purpose,
    segment,
    kind,
    price,
    priceLabel: formatINR(price, purpose === "rent"),
    priceSuffix,
    bhk,
    sqft,
    sqftLabel,
    locality,
    area: text(fd, "area", 60),
    status,
    facing: text(fd, "facing", 40) || "—",
    floor: text(fd, "floor", 40) || "—",
    parking: text(fd, "parking", 40) || "—",
    furnishing: furnishing || "—",
    possession: text(fd, "possession", 40) || "—",
    ageOfProperty: text(fd, "ageOfProperty", 40) || "—",
    images: lines(fd, "images").filter((u) => /^https:\/\//.test(u)).slice(0, 12),
    specs,
    desc: text(fd, "desc", 1500),
    highlights: lines(fd, "highlights").slice(0, 10),
    amenities: lines(fd, "amenities").slice(0, 20),
    featured: fd.get("featured") === "on",
    demo: false,
    ...(fd.get("hidden") === "on" ? { hidden: true } : {}),
  } as Property;
}

export async function saveListing(fd: FormData) {
  await requireAdmin();
  const editId = text(fd, "id", 120);
  const formPath = `/admin/listings/${editId || "new"}`;
  let savedId = "";
  await guarded(formPath, async () => {
    const list = (await readListings()) || [];
    const existing = editId ? list.find((p) => p.id === editId) : undefined;
    if (editId && !existing) throw new UserError("Listing not found.");
    const item = buildListing(fd, existing, new Set(list.map((p) => p.id)));
    if (!item.images.length) throw new UserError("Add at least one photo.");
    const next = existing ? list.map((p) => (p.id === existing.id ? item : p)) : [item, ...list];
    await setJSON("listings", next);
    savedId = item.id;
  });
  refreshSite();
  back("/admin/listings", `Saved “${text(fd, "title", 120)}” (${savedId}).`);
}

export async function deleteListing(fd: FormData) {
  await requireAdmin();
  const id = text(fd, "id", 120);
  await guarded("/admin/listings", async () => {
    const list = (await readListings()) || [];
    await setJSON("listings", list.filter((p) => p.id !== id));
  });
  refreshSite();
  back("/admin/listings", "Listing deleted.");
}

export async function toggleListing(fd: FormData) {
  await requireAdmin();
  const id = text(fd, "id", 120);
  const field = text(fd, "field") === "hidden" ? "hidden" : "featured";
  await guarded("/admin/listings", async () => {
    const list = (await readListings()) || [];
    await setJSON(
      "listings",
      list.map((p) => (p.id === id ? { ...p, [field]: !(p as Property & { hidden?: boolean })[field] } : p))
    );
  });
  refreshSite();
  back("/admin/listings", "Updated.");
}

// ---------------- Settings (content + alerts) ----------------
async function saveSettings(patch: Partial<SiteSettings>) {
  const current = (await getJSON<Partial<SiteSettings>>("settings")) || {};
  await setJSON("settings", { ...current, ...patch });
}

export async function saveContent(fd: FormData) {
  await requireAdmin();
  await guarded("/admin/content", async () => {
    const phoneDisplay = text(fd, "phoneDisplay", 30);
    const digits = phoneDisplay.replace(/\D/g, "");
    if (digits.length < 10) throw new UserError("Enter a valid phone number with country code, e.g. +91 70119 66692.");
    const wa = text(fd, "whatsapp", 30).replace(/\D/g, "") || digits;
    const email = text(fd, "email", 80);
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new UserError("That email address does not look right.");
    await saveSettings({
      phoneDisplay,
      phoneDial: "+" + digits,
      whatsapp: wa,
      otherPhones: text(fd, "otherPhones", 200)
        .split(/[\n,]+/)
        .map((x) => x.trim())
        .filter((x) => x.replace(/\D/g, "").length >= 10)
        .slice(0, 5)
        .join("\n"),
      email,
      addressLine1: text(fd, "addressLine1", 120) || DEFAULT_SETTINGS.addressLine1,
      addressLine2: text(fd, "addressLine2", 120) || DEFAULT_SETTINGS.addressLine2,
      hours: text(fd, "hours", 80) || DEFAULT_SETTINGS.hours,
      hoursShort: text(fd, "hoursShort", 40) || DEFAULT_SETTINGS.hoursShort,
      nriFamilies: text(fd, "nriFamilies", 10).replace(/[^\d+]/g, ""),
      heroTitle: text(fd, "heroTitle", 140) || DEFAULT_SETTINGS.heroTitle,
      heroAccent: text(fd, "heroAccent", 100),
      heroLede: text(fd, "heroLede", 400) || DEFAULT_SETTINGS.heroLede,
    });
  });
  refreshSite();
  back("/admin/content", "Website content saved. It is live now.");
}

export async function resetHero() {
  await requireAdmin();
  await guarded("/admin/content", () => saveSettings({ heroTitle: DEFAULT_SETTINGS.heroTitle, heroAccent: DEFAULT_SETTINGS.heroAccent, heroLede: DEFAULT_SETTINGS.heroLede }));
  refreshSite();
  back("/admin/content", "Homepage headline reset to the default.");
}

export async function saveAlerts(fd: FormData) {
  await requireAdmin();
  await guarded("/admin/alerts", async () => {
    const phone = text(fd, "callmebotPhone", 20).replace(/\D/g, "");
    const key = text(fd, "callmebotKey", 40);
    const current = await readSettings();
    if (phone && phone.length < 11) throw new UserError("Enter the WhatsApp number with country code, e.g. 917011966692.");
    if (phone && !key && phone !== current.callmebotPhone) throw new UserError("Enter the CallMeBot API key for this new number.");
    await saveSettings({
      visitAlerts: fd.get("visitAlerts") === "on",
      enquiryAlerts: fd.get("enquiryAlerts") === "on",
      callmebotPhone: phone,
      // Keep the saved key when the field is left blank.
      callmebotKey: phone ? key || current.callmebotKey : "",
    });
  });
  back("/admin/alerts", "Alert settings saved.");
}

export async function sendTestAlert() {
  await requireAdmin();
  const s = await readSettings();
  setAlertOverrides({ callmebotPhone: s.callmebotPhone, callmebotKey: s.callmebotKey });
  if (!alertsConfigured()) back("/admin/alerts", "No alert channel is set up yet. Add the CallMeBot number and API key first.", "err");
  let ok = false;
  try {
    ok = await deliverAlert("Avenue Properties — test alert from the admin panel ✅\nIf you can read this, website alerts are working.");
  } catch {
    ok = false;
  }
  if (!ok) back("/admin/alerts", "The test alert could not be delivered. Check the number and API key.", "err");
  back("/admin/alerts", "Test alert sent. Check WhatsApp.");
}

// ---------------- Reviews ----------------
export async function refreshReviews() {
  await requireAdmin();
  revalidateTag(GOOGLE_TAG);
  revalidatePath("/");
  back("/admin/reviews", "Google reviews refreshed.");
}

// ---------------- Testimonials ----------------
export async function saveTestimonial(fd: FormData) {
  await requireAdmin();
  await guarded("/admin/testimonials", async () => {
    const quote = text(fd, "quote", 800);
    const name = text(fd, "name", 60);
    if (!quote || !name) throw new UserError("Name and testimonial text are required.");
    const item: Testimonial = { id: text(fd, "id", 40) || Date.now().toString(36), quote, name, role: text(fd, "role", 80), avatar: "" };
    const avatar = text(fd, "avatar", 400);
    if (/^https:\/\//.test(avatar)) item.avatar = avatar;
    const list = (await readTestimonials()) || [];
    const exists = list.some((t) => t.id === item.id);
    await setJSON("testimonials", exists ? list.map((t) => (t.id === item.id ? item : t)) : [...list, item]);
  });
  refreshSite();
  back("/admin/testimonials", "Testimonial saved.");
}

export async function deleteTestimonial(fd: FormData) {
  await requireAdmin();
  const id = text(fd, "id", 40);
  await guarded("/admin/testimonials", async () => {
    const list = (await readTestimonials()) || [];
    const next = list.filter((t) => t.id !== id);
    if (next.length) await setJSON("testimonials", next);
    else await del("testimonials");
  });
  refreshSite();
  back("/admin/testimonials", "Testimonial deleted.");
}
