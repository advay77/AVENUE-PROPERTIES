import { alertsConfigured, clickText, deliverAlert, deviceLabel, enquiryText, setAlertOverrides, visitText } from "@/lib/alerts";
import { readSettings } from "@/lib/data";
import { rateLimit } from "@/lib/store";
import { recordLead, recordVisit } from "@/lib/tracking";

function decodeHeader(value: string | null) {
  if (!value) return "";
  try {
    return decodeURIComponent(value).slice(0, 60);
  } catch {
    return value.slice(0, 60);
  }
}

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Only accept calls from this website's own pages (blocks other sites posting spam through visitors' browsers). */
function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host === (request.headers.get("x-forwarded-host") || request.headers.get("host"));
  } catch {
    return false;
  }
}

const deny = (status: number) => Response.json({ ok: false, delivered: false }, { status });

export async function POST(request: Request) {
  if (!sameOrigin(request)) return deny(403);
  if (!(request.headers.get("content-type") || "").includes("application/json")) return deny(415);
  const raw = await request.text();
  if (raw.length > 8000) return deny(413);

  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return deny(400);
  }

  const kind = body.kind === "visit" || body.kind === "enquiry" || body.kind === "click" ? body.kind : "";
  if (!kind) return deny(400);

  const ip = (request.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "local";
  // Visits: 30 per 10 min per IP. Enquiries: 5 per 10 min per IP and 60 per hour site-wide.
  // WhatsApp button taps: 5 per 10 min per IP and 100 per hour site-wide.
  const allowed =
    kind === "visit"
      ? await rateLimit("visit:" + ip, 30, 600)
      : kind === "click"
        ? (await rateLimit("click:" + ip, 5, 600)) && (await rateLimit("click:all", 100, 3600))
        : (await rateLimit("enq:" + ip, 5, 600)) && (await rateLimit("enq:all", 60, 3600));
  if (!allowed) return deny(429);

  // Spam trap filled in: pretend success, save nothing.
  if (kind === "enquiry" && typeof body.hp === "string" && body.hp.trim()) return Response.json({ ok: true, delivered: false });

  const path = str(body.path, 200) || "/";
  const settings = await readSettings();
  setAlertOverrides({ callmebotPhone: settings.callmebotPhone, callmebotKey: settings.callmebotKey });
  let text: string;
  let wanted: boolean;

  if (kind === "click") {
    text = clickText({
      label: str(body.label, 80),
      path,
      city: decodeHeader(request.headers.get("x-vercel-ip-city")),
      region: decodeHeader(request.headers.get("x-vercel-ip-country-region")),
      country: decodeHeader(request.headers.get("x-vercel-ip-country")),
      device: deviceLabel(request.headers.get("user-agent") || ""),
    });
    wanted = settings.enquiryAlerts;
  } else if (kind === "visit") {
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
      email: /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(str(body.email, 80)) ? str(body.email, 80) : "",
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
