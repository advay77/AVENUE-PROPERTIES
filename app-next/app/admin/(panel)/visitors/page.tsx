import { istDateTime } from "@/lib/admin";
import { getVisitStats, referrerLabel } from "@/lib/tracking";

function Top({ title, rows, empty }: { title: string; rows: [string, number][]; empty: string }) {
  const max = Math.max(1, ...rows.map((r) => r[1]));
  return (
    <section className="adm-card">
      <h2>{title}</h2>
      {rows.length ? (
        <ul className="adm-bars">
          {rows.map(([k, n]) => (
            <li key={k}>
              <span className="adm-bar-label">{k}</span>
              <span className="adm-bar"><i style={{ width: `${(n / max) * 100}%` }} /></span>
              <b>{n}</b>
            </li>
          ))}
        </ul>
      ) : (
        <p className="adm-muted">{empty}</p>
      )}
    </section>
  );
}

export default async function VisitorsPage() {
  const s = await getVisitStats(30);
  const max = Math.max(1, ...s.daily.map((d) => d.total));
  return (
    <>
      <h1 className="adm-h1">Visitors</h1>
      <p className="adm-muted">One visit = one person opening the website (counted once per 2 hours per browser). Locations are approximate, city-level.</p>
      <div className="adm-stats">
        <div className="adm-stat"><span>Today</span><b>{s.today}</b></div>
        <div className="adm-stat"><span>Last 7 days</span><b>{s.week}</b></div>
        <div className="adm-stat"><span>Last 30 days</span><b>{s.month}</b></div>
      </div>
      <section className="adm-card">
        <h2>Visits per day (last 30 days)</h2>
        <div className="adm-chart" role="img" aria-label="Visits per day">
          {s.daily.map((d) => (
            <div key={d.date} title={`${d.date}: ${d.total}`}>
              <i style={{ height: `${(d.total / max) * 100}%` }} />
              <small>{d.date.slice(8)}</small>
            </div>
          ))}
        </div>
      </section>
      <div className="adm-grid2">
        <Top title="Most visited pages" rows={s.pages} empty="No visits yet." />
        <Top title="Where visitors came from" rows={s.referrers} empty="No visits yet." />
        <Top title="Cities" rows={s.cities} empty="City shows up on the live website (Vercel adds it)." />
        <Top title="Countries" rows={s.countries} empty="Country shows up on the live website (Vercel adds it)." />
      </div>
      <section className="adm-card">
        <h2>Latest visits</h2>
        {s.recent.length ? (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead><tr><th>Time (IST)</th><th>Page</th><th>Location</th><th>Device</th><th>From</th></tr></thead>
              <tbody>
                {s.recent.map((v, i) => (
                  <tr key={v.at + "-" + i}>
                    <td>{istDateTime(v.at)}</td>
                    <td>{v.path}</td>
                    <td>{[v.city, v.country].filter(Boolean).join(", ") || "—"}</td>
                    <td>{v.device || "—"}</td>
                    <td>{referrerLabel(v.referrer)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="adm-muted">No visits recorded yet.</p>
        )}
      </section>
    </>
  );
}
