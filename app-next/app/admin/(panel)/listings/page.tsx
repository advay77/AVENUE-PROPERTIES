import Link from "next/link";
import { readListings } from "@/lib/data";
import { KIND_LABEL, type Property } from "@/lib/site";
import { deleteListing, importSampleListings, startEmptyListings, toggleListing } from "../../actions";
import { Flash } from "../Flash";
import { ConfirmButton } from "../ui";

type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function ListingsPage({ searchParams }: { searchParams: SP }) {
  const list = (await readListings()) as (Property & { hidden?: boolean })[] | null;
  return (
    <>
      <div className="adm-head">
        <h1 className="adm-h1">Listings</h1>
        {list ? <Link className="adm-btn adm-btn--primary" href="/admin/listings/new">+ Add listing</Link> : null}
      </div>
      <Flash searchParams={searchParams} />
      {!list ? (
        <section className="adm-card">
          <h2>The website is showing the 18 sample listings</h2>
          <p className="adm-muted">Choose how to start. Either way, the “Sample listing / Demo content” labels disappear from the website.</p>
          <div className="adm-row">
            <form action={importSampleListings}>
              <button className="adm-btn adm-btn--primary">Copy the sample listings here so I can edit them</button>
            </form>
            <form action={startEmptyListings}>
              <button className="adm-btn">Start with an empty list</button>
            </form>
          </div>
        </section>
      ) : !list.length ? (
        <p className="adm-card adm-muted">No listings yet. Click “Add listing” to put your first property on the website.</p>
      ) : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Property</th>
                <th>Price</th>
                <th>Type</th>
                <th>Featured</th>
                <th>On website</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {list.map((p) => (
                <tr key={p.id} className={p.hidden ? "is-muted" : ""}>
                  <td>
                    <div className="adm-prop">
                      {p.images[0] ? <img src={p.images[0]} alt="" /> : <span className="adm-thumb" />}
                      <span>
                        <strong>{p.title}</strong>
                        <small>{p.locality}{p.area ? `, ${p.area}` : ""}</small>
                      </span>
                    </div>
                  </td>
                  <td>{p.priceLabel}<small className="adm-block adm-muted">{p.purpose === "rent" ? "Rent" : "Sale"}</small></td>
                  <td>{KIND_LABEL[p.kind]}<small className="adm-block adm-muted">{p.segment}</small></td>
                  <td>
                    <form action={toggleListing}>
                      <input type="hidden" name="id" value={p.id} />
                      <input type="hidden" name="field" value="featured" />
                      <button className={p.featured ? "adm-toggle is-on" : "adm-toggle"} title="Show on the home page">{p.featured ? "Yes" : "No"}</button>
                    </form>
                  </td>
                  <td>
                    <form action={toggleListing}>
                      <input type="hidden" name="id" value={p.id} />
                      <input type="hidden" name="field" value="hidden" />
                      <button className={!p.hidden ? "adm-toggle is-on" : "adm-toggle"} title="Hide without deleting">{p.hidden ? "Hidden" : "Visible"}</button>
                    </form>
                  </td>
                  <td className="adm-actions">
                    <Link className="adm-btn adm-btn--sm" href={`/admin/listings/${p.id}`}>Edit</Link>
                    <a className="adm-btn adm-btn--sm" href={`/property/${p.id}`} target="_blank" rel="noopener">View</a>
                    <form action={deleteListing}>
                      <input type="hidden" name="id" value={p.id} />
                      <ConfirmButton className="adm-link adm-link--danger" message="Delete this listing from the website?">Delete</ConfirmButton>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
