type EnquiryBody = {
  name?: string;
  phone?: string;
  email?: string;
  intent?: string;
  budget?: string;
  area?: string;
  message?: string;
  path?: string;
};

function clip(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

/** Optional CallMeBot number/key saved in Admin → Alerts; they override the env vars. */
export type AlertOverrides = { callmebotPhone?: string; callmebotKey?: string };
let overrides: AlertOverrides = {};
export function setAlertOverrides(o: AlertOverrides) {
  overrides = o;
}

function callMeBot() {
  const phone = (overrides.callmebotPhone || process.env.CALLMEBOT_PHONE || "").replace(/\D/g, "");
  const key = overrides.callmebotPhone && overrides.callmebotKey ? overrides.callmebotKey : process.env.CALLMEBOT_APIKEY || "";
  return { phone, key };
}

function callMeBotConfigured() {
  const c = callMeBot();
  return Boolean(c.phone && c.key);
}

export function alertChannels() {
  return {
    callmebot: callMeBotConfigured() ? "+" + callMeBot().phone + (overrides.callmebotPhone ? " (set in admin)" : " (Vercel env)") : "",
    whatsappCloud: whatsappCloudConfigured(),
    telegram: Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID),
    discord: Boolean(process.env.DISCORD_WEBHOOK_URL),
    email: Boolean(process.env.WEB3FORMS_ACCESS_KEY),
  };
}

function whatsappCloudConfigured() {
  return Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID && process.env.WHATSAPP_TO);
}

export function alertsConfigured() {
  return Boolean(
    callMeBotConfigured() ||
      whatsappCloudConfigured() ||
      (process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID) ||
      process.env.DISCORD_WEBHOOK_URL ||
      process.env.WEB3FORMS_ACCESS_KEY
  );
}

function istNow() {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date());
}

export type VisitInfo = { path: string; referrer: string; city?: string; region?: string; country?: string; device?: string };

export function visitText(v: VisitInfo) {
  const place = [v.city, v.region, v.country].filter(Boolean).join(", ");
  return [
    "Avenue Properties — someone is on your website",
    "Page: " + (v.path || "/"),
    place ? "Location (approx.): " + place : "",
    v.device ? "Device: " + v.device : "",
    "Came from: " + (v.referrer || "direct / typed the address"),
    "Time: " + istNow() + " IST",
  ]
    .filter(Boolean)
    .join("\n");
}

export function clickText(v: { label: string; path: string; city: string; region: string; country: string; device: string }) {
  const place = [v.city, v.region, v.country].filter(Boolean).join(", ");
  return [
    "Avenue Properties — hot lead! Someone tapped “" + (v.label || "WhatsApp") + "” and is opening WhatsApp to message you",
    "Page: " + (v.path || "/"),
    place ? "Location (approx.): " + place : "",
    v.device ? "Device: " + v.device : "",
    "Time: " + istNow() + " IST",
    "Check your business WhatsApp for their message.",
  ]
    .filter(Boolean)
    .join("\n");
}

/** Rough, privacy-friendly device label from the user-agent string. */
export function deviceLabel(ua: string) {
  if (!ua) return "";
  const os = /iPhone|iPad/.test(ua) ? "iPhone/iPad" : /Android/.test(ua) ? "Android" : /Windows/.test(ua) ? "Windows" : /Mac OS X/.test(ua) ? "Mac" : /Linux/.test(ua) ? "Linux" : "";
  const kind = /Mobi|iPhone|Android.+Mobile/.test(ua) ? "mobile" : "desktop";
  return os ? `${os} (${kind})` : kind;
}

export function enquiryText(body: EnquiryBody) {
  return [
    "Avenue Properties — new enquiry",
    "Name: " + clip(body.name, 80),
    "Phone: " + clip(body.phone, 20),
    body.email ? "Email: " + clip(body.email, 80) : "",
    body.intent ? "Intent: " + clip(body.intent, 80) : "",
    body.budget ? "Budget: " + clip(body.budget, 80) : "",
    body.area ? "Locality: " + clip(body.area, 120) : "",
    body.message ? "Message: " + clip(body.message, 1000) : "",
    "Page: " + (clip(body.path, 200) || "/"),
    "Time: " + istNow() + " IST",
  ]
    .filter(Boolean)
    .join("\n");
}

async function postJson(url: string, payload: unknown) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(8000),
  });
  return res.ok;
}

async function sendCallMeBot(text: string) {
  const url =
    "https://api.callmebot.com/whatsapp.php?phone=" +
    encodeURIComponent(callMeBot().phone) +
    "&apikey=" +
    encodeURIComponent(callMeBot().key) +
    "&text=" +
    encodeURIComponent(text.slice(0, 1500));
  const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
  return res.ok;
}

/**
 * WhatsApp Cloud API (Meta). Business-initiated messages must use an approved template,
 * so WHATSAPP_TEMPLATE is used when set (one body parameter = the alert text).
 * Without a template only a plain text message is attempted, which Meta delivers only
 * if the owner's number has messaged the business number in the last 24 hours.
 */
async function sendWhatsAppCloud(text: string) {
  const template = process.env.WHATSAPP_TEMPLATE;
  const body = template
    ? {
        messaging_product: "whatsapp",
        to: process.env.WHATSAPP_TO,
        type: "template",
        template: {
          name: template,
          language: { code: process.env.WHATSAPP_TEMPLATE_LANG || "en" },
          components: [{ type: "body", parameters: [{ type: "text", text: text.replace(/\n+/g, " · ").slice(0, 1000) }] }],
        },
      }
    : { messaging_product: "whatsapp", to: process.env.WHATSAPP_TO, type: "text", text: { body: text.slice(0, 4000) } };
  const res = await fetch(`https://graph.facebook.com/v21.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + process.env.WHATSAPP_TOKEN },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });
  return res.ok;
}

export async function deliverAlert(text: string) {
  const jobs: Promise<boolean>[] = [];
  if (callMeBotConfigured()) jobs.push(sendCallMeBot(text));
  if (whatsappCloudConfigured()) jobs.push(sendWhatsAppCloud(text));
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chat = process.env.TELEGRAM_CHAT_ID;
  if (token && chat) {
    jobs.push(
      postJson("https://api.telegram.org/bot" + token + "/sendMessage", {
        chat_id: chat,
        text: text.slice(0, 4000),
        disable_web_page_preview: true,
      })
    );
  }
  const discord = process.env.DISCORD_WEBHOOK_URL;
  if (discord) jobs.push(postJson(discord, { content: text.slice(0, 1900) }));
  const web3 = process.env.WEB3FORMS_ACCESS_KEY;
  if (web3) {
    jobs.push(
      postJson("https://api.web3forms.com/submit", {
        access_key: web3,
        subject: text.split("\n")[0] || "Avenue Properties alert",
        message: text,
      })
    );
  }
  if (!jobs.length) return false;
  const results = await Promise.allSettled(jobs);
  return results.some((result) => result.status === "fulfilled" && result.value);
}
