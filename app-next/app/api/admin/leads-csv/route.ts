import { cookies } from "next/headers";
import { SESSION_COOKIE, verifySession } from "@/lib/auth";
import { getLeads } from "@/lib/tracking";

export const dynamic = "force-dynamic";

function cell(v: string) {
  const s = String(v ?? "");
  // Neutralise spreadsheet formulas, then quote.
  const safe = /^[=+\-@]/.test(s) ? "'" + s : s;
  return '"' + safe.replace(/"/g, '""') + '"';
}

export async function GET() {
  const jar = await cookies();
  if (!(await verifySession(jar.get(SESSION_COOKIE)?.value))) return new Response("Not signed in", { status: 401 });
  const leads = await getLeads();
  const head = ["Date (IST)", "Name", "Phone", "Email", "Wants", "Budget", "Locality", "Message", "Page", "Status", "Notes"];
  const fmt = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });
  const rows = leads.map((l) => [fmt.format(new Date(l.createdAt)), l.name, l.phone, l.email, l.intent, l.budget, l.area, l.message, l.page, l.status, l.notes].map(cell).join(","));
  return new Response("﻿" + [head.map(cell).join(","), ...rows].join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="avenue-leads-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
