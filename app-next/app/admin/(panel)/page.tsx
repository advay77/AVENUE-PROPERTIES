import Link from "next/link";
import { alertChannels, setAlertOverrides } from "@/lib/alerts";
import { istDateTime } from "@/lib/admin";
import { readListings, readSettings } from "@/lib/data";
import { getGooglePlace } from "@/lib/google";
import { storeStatus } from "@/lib/store";
import { getLeads, getVisitStats } from "@/lib/tracking";

export default async function Dashboard() {
  const [stats, leads, listings, settings, google] = await Promise.all([getVisitStats(7), getLeads(), readListings(), readSettings(), getGooglePlace([])]);
  setAlertOverrides({ callmebotPhone: settings.callmebotPhone, callmebotKey: settings.callmebotKey });
  const ch = alertChannels();
  const fresh = leads.filter((l) => l.status === "new");
  const setup: [boolean, string, string][] = [
    [storeStatus() !== "none", "Database connected (Upstash Redis)", "/admin"],
    [Boolean(ch.callmebot || ch.whatsappCloud), "WhatsApp alerts set up", "/admin/alerts"],
    [Boolean(process.env.GOOGLE_PLACES_API_KEY), "Google Places API key added (reliable live reviews)", "/admin/reviews"],
    [Boolean(process.env.BLOB_READ_WRITE_TOKEN), "Photo storage connected (Vercel Blob)", "/admin/listings"],
    [listings !== null, "Real listings added (not the sample set)", "/admin/listings"],
    [Boolean(settings.email), "Email address added to the website", "/admin/content"],
  ];
  return (
    <>
      <h1 className="adm-h1">Dashboard</h1>
      <div className="adm-stats">
        <Link href="/admin/visitors" className="adm-stat"><span>Visitors today</span><b>{stats.today}</b><small>{stats.week} in the last 7 days</small></Link>
        <Link href="/admin/leads?status=new" className="adm-stat"><span>New enquiries</span><b>{fresh.length}</b><small>{leads.length} in total</small></Link>
        <Link href="/admin/listings" className="adm-stat"><span>Listings on site</span><b>{listings ? listings.length : "Sample"}</b><small>{listings ? "managed here" : "demo set showing"}</small></Link>
        <Link href="/admin/reviews" className="adm-stat"><span>Google rating</span><b>{google.live && google.rating != null ? google.rating.toFixed(1) : "—"}</b><small>{google.live && google.total != null ? `${google.total} reviews` : "not loading — see Reviews"}</small></Link>
      </div>

      <div className="adm-grid2">
        <section className="adm-card">
          <h2>Latest enquiries</h2>
          {leads.length ? (
            <ul className="adm-mini">
              {leads.slice(0, 6).map((l) => (
                <li key={l.id}>
                  <span>
                    <strong>{l.name}</strong> · {l.intent || "Enquiry"}
                    <small>{istDateTime(l.createdAt)}</small>
                  </span>
                  <span className={`adm-pill adm-pill--${l.status}`}>{l.status}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="adm-muted">No enquiries yet. Every form submitted on the website will appear here.</p>
          )}
          <Link className="adm-btn" href="/admin/leads">All enquiries</Link>
        </section>
        <section className="adm-card">
          <h2>Setup checklist</h2>
          <ul className="adm-check">
            {setup.map(([ok, label, href]) => (
              <li key={label} className={ok ? "is-ok" : ""}>
                <span aria-hidden="true">{ok ? "✓" : "!"}</span>
                <Link href={href}>{label}</Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
