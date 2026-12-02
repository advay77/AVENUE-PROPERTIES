import { alertsConfigured, deliverAlert, deviceLabel, enquiryText, setAlertOverrides, visitText } from "@/lib/alerts";
import { readSettings } from "@/lib/data";
import { recordLead, recordVisit } from "@/lib/tracking";

const hits = new Map<string, number[]>();

function limited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((at) => now - at < 10 * 60 * 1000);
  if (recent.length >= 12) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  return false;
}

function decodeHeader(value: string | null) {
  if (!value) return "";
  try {
    return decodeURIComponent(value).slice(0, 60);
  } catch {
    return value.slice(0, 60);
  }
}

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function POST(request: Request) {
  const ip = (request.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "local";
  if (limited(ip)) return Response.json({ ok: false, delivered: false }, { status: 429 });

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ ok: false, delivered: false }, { status: 400 });
  }

  const kind = body.kind === "visit" || body.kind === "enquiry" ? body.kind : "";
  if (!kind) return Response.json({ ok: false, delivered: false }, { status: 400 });

  const path = str(body.path, 200) || "/";
  const settings = await readSettings();
  setAlertOverrides({ callmebotPhone: settings.callmebotPhone, callmebotKey: settings.callmebotKey });
  let text: string;
  let wanted: boolean;

  if (kind === "visit") {
    const visit = {
      at: Date.now(),
      path,
      referrer: str(body.referrer, 300),
      // Vercel adds these headers on every request; they are city-level, not exact.
      city: decodeHeader(request.headers.get("x-vercel-ip-city")),
      region: decodeHeader(request.headers.get("x-vercel-ip-country-region")),
      country: decodeHeader(request.headers.get("x-vercel-ip-country")),
      device: deviceLabel(request.headers.get("user-agent") || ""),
    };
    await recordVisit(visit).catch(() => {});
    text = visitText(visit);
    wanted = settings.visitAlerts;
  } else {
    const name = str(body.name, 80);
    const phone = str(body.phone, 20);
    const digits = phone.replace(/\D/g, "");
    if (name.length < 2 || !(digits.length === 10 || (digits.length === 12 && digits.startsWith("91")))) {
      return Response.json({ ok: false, delivered: false }, { status: 400 });
    }
    const lead = {
      name,
      phone,
      email: str(body.email, 80),
      intent: str(body.intent, 80),
      budget: str(body.budget, 80),
      area: str(body.area, 120),
      message: str(body.message, 1000),
      page: path,
    };
    await recordLead(lead).catch(() => {});
    text = enquiryText({ ...lead, path });
    wanted = settings.enquiryAlerts;
  }

  if (!wanted || !alertsConfigured()) return Response.json({ ok: true, delivered: false, configured: alertsConfigured() });
  try {
    const delivered = await deliverAlert(text);
    return Response.json({ ok: true, delivered, configured: true });
  } catch {
    return Response.json({ ok: true, delivered: false, configured: true });
  }
}
