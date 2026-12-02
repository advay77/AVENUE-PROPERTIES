import Link from "next/link";
import { istDateTime } from "@/lib/admin";
import { LEAD_STATUSES, getLeads } from "@/lib/tracking";
import { deleteLead, updateLead } from "../../actions";
import { Flash } from "../Flash";
import { ConfirmButton } from "../ui";

type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function LeadsPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const status = typeof sp.status === "string" ? sp.status : "";
  const q = typeof sp.q === "string" ? sp.q.trim().toLowerCase() : "";
  const all = await getLeads();
  const leads = all.filter((l) => (!status || l.status === status) && (!q || `${l.name} ${l.phone} ${l.email} ${l.area} ${l.message}`.toLowerCase().includes(q)));
  const ret = `/admin/leads${status ? `?status=${status}` : ""}`;
  return (
    <>
      <div className="adm-head">
        <h1 className="adm-h1">Enquiries</h1>
        <a className="adm-btn" href="/api/admin/leads-csv">Download Excel (CSV)</a>
      </div>
      <Flash searchParams={searchParams} />
      <div className="adm-filters">
        <Link href="/admin/leads" className={!status ? "is-on" : ""}>All ({all.length})</Link>
        {LEAD_STATUSES.map(([s, label]) => (
          <Link key={s} href={`/admin/leads?status=${s}`} className={status === s ? "is-on" : ""}>
            {label} ({all.filter((l) => l.status === s).length})
          </Link>
        ))}
        <form className="adm-search">
          {status ? <input type="hidden" name="status" value={status} /> : null}
          <input name="q" placeholder="Search name, phone, sector…" defaultValue={q} />
        </form>
      </div>
      {!leads.length ? <p className="adm-card adm-muted">No enquiries {status || q ? "match this filter" : "yet. Every form submitted on the website will appear here"}.</p> : null}
      <div className="adm-leads">
        {leads.map((l) => {
          const digits = l.phone.replace(/\D/g, "");
          const wa = digits.length === 10 ? "91" + digits : digits;
          return (
            <article key={l.id} className="adm-card adm-lead">
              <header>
                <div>
                  <h3>{l.name}</h3>
                  <p className="adm-muted">
                    {istDateTime(l.createdAt)} · from {l.page}
                  </p>
                </div>
                <span className={`adm-pill adm-pill--${l.status}`}>{LEAD_STATUSES.find(([s]) => s === l.status)?.[1]}</span>
              </header>
              <dl className="adm-dl">
                <div><dt>Phone</dt><dd>{l.phone}</dd></div>
                {l.email ? <div><dt>Email</dt><dd>{l.email}</dd></div> : null}
                {l.intent ? <div><dt>Wants</dt><dd>{l.intent}</dd></div> : null}
                {l.budget ? <div><dt>Budget</dt><dd>{l.budget}</dd></div> : null}
                {l.area ? <div><dt>Locality</dt><dd>{l.area}</dd></div> : null}
              </dl>
              {l.message ? <p className="adm-msg">{l.message}</p> : null}
              <div className="adm-row">
                <a className="adm-btn adm-btn--wa" href={`https://wa.me/${wa}?text=${encodeURIComponent(`Hi ${l.name}, this is Avenue Properties regarding your enquiry.`)}`} target="_blank" rel="noopener">
                  WhatsApp
                </a>
                <a className="adm-btn" href={`tel:+${wa}`}>Call</a>
                {l.email ? <a className="adm-btn" href={`mailto:${l.email}`}>Email</a> : null}
              </div>
              <form action={updateLead} className="adm-lead-form">
                <input type="hidden" name="id" value={l.id} />
                <input type="hidden" name="return" value={ret} />
                <select name="status" defaultValue={l.status} aria-label="Status">
                  {LEAD_STATUSES.map(([s, label]) => (
                    <option key={s} value={s}>{label}</option>
                  ))}
                </select>
                <textarea name="notes" rows={2} placeholder="Notes (e.g. called Monday, wants 3 BHK in Sector 75)" defaultValue={l.notes} aria-label="Notes" />
                <button className="adm-btn adm-btn--primary">Save</button>
              </form>
              <form action={deleteLead} className="adm-del">
                <input type="hidden" name="id" value={l.id} />
                <input type="hidden" name="return" value={ret} />
                <ConfirmButton className="adm-link adm-link--danger" message="Delete this enquiry permanently?">Delete enquiry</ConfirmButton>
              </form>
            </article>
          );
        })}
      </div>
    </>
  );
}
