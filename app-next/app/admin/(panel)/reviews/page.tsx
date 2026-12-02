import { getGooglePlace, googleBusiness } from "@/lib/google";
import { refreshReviews } from "../../actions";
import { Flash } from "../Flash";
import { CopyButton } from "../ui";

type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function ReviewsPage({ searchParams }: { searchParams: SP }) {
  const g = await getGooglePlace([]);
  const ask = `Thank you for choosing Avenue Properties! If you were happy with our service, could you leave us a quick Google review? It takes a minute: ${googleBusiness.writeReviewUrl}`;
  return (
    <>
      <h1 className="adm-h1">Google reviews</h1>
      <Flash searchParams={searchParams} />
      <div className="adm-stats">
        <div className="adm-stat"><span>Rating</span><b>{g.live && g.rating != null ? g.rating.toFixed(1) : "—"}</b><small>out of 5</small></div>
        <div className="adm-stat"><span>Total reviews</span><b>{g.live && g.total != null ? g.total : "—"}</b><small>on Google</small></div>
        <div className="adm-stat"><span>Source</span><b className="adm-small-b">{g.source === "places" ? "Google API" : g.source === "listing" ? "Public page" : "Not loading"}</b><small>refreshes every 20 min</small></div>
      </div>
      {!g.live ? (
        <p className="adm-alert adm-alert--err">
          Google reviews are not loading right now, so the website shows a placeholder. For reliable live reviews add <code>GOOGLE_PLACES_API_KEY</code> in Vercel → Settings → Environment Variables (Google Cloud → enable “Places API (New)” → create an API key).
        </p>
      ) : g.source === "listing" ? (
        <p className="adm-alert">Reviews are being read from Google’s public page. This works, but Google can block it at any time — adding <code>GOOGLE_PLACES_API_KEY</code> makes it reliable.</p>
      ) : null}
      <div className="adm-grid2">
        <section className="adm-card">
          <h2>Get more reviews</h2>
          <p className="adm-muted">Send this link to happy clients. It opens Google’s review box for Avenue Properties directly.</p>
          <input readOnly value={googleBusiness.writeReviewUrl} className="adm-copy-input" />
          <div className="adm-row">
            <CopyButton value={googleBusiness.writeReviewUrl} label="Copy review link" />
            <a className="adm-btn adm-btn--wa" href={`https://wa.me/?text=${encodeURIComponent(ask)}`} target="_blank" rel="noopener">Send on WhatsApp</a>
            <a className="adm-btn" href={googleBusiness.reviewsUrl} target="_blank" rel="noopener">Open on Google</a>
          </div>
        </section>
        <section className="adm-card">
          <h2>Refresh</h2>
          <p className="adm-muted">The website updates reviews automatically every 20 minutes. Use this after a new review to update it right away.</p>
          <form action={refreshReviews}><button className="adm-btn adm-btn--primary">Refresh reviews now</button></form>
        </section>
      </div>
      <section className="adm-card">
        <h2>Reviews shown on the website</h2>
        {g.reviews.length ? (
          <ul className="adm-reviews">
            {g.reviews.map((r, i) => (
              <li key={i}>
                <strong>{r.author}</strong> · {"★".repeat(Math.round(r.rating))}{"☆".repeat(5 - Math.round(r.rating))} · <span className="adm-muted">{r.time}</span>
                <p>{r.text}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="adm-muted">None loaded.</p>
        )}
      </section>
    </>
  );
}
