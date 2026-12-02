import Link from "next/link";
import { notFound } from "next/navigation";
import { readListings } from "@/lib/data";
import { KIND_LABEL, type Property } from "@/lib/site";
import { saveListing } from "../../../actions";
import { Flash } from "../../Flash";
import { ImageField } from "../../ui";

type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function EditListing({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SP }) {
  const { id } = await params;
  const list = (await readListings()) as (Property & { hidden?: boolean })[] | null;
  const isNew = id === "new";
  const p = isNew ? undefined : list?.find((x) => x.id === id);
  if (!isNew && !p) notFound();
  const v = (k: keyof Property) => {
    const val = p?.[k];
    return val == null || val === "—" ? "" : String(val);
  };
  return (
    <>
      <div className="adm-head">
        <h1 className="adm-h1">{isNew ? "Add listing" : "Edit listing"}</h1>
        <Link className="adm-btn" href="/admin/listings">← Back to listings</Link>
      </div>
      <Flash searchParams={searchParams} />
      {!list ? <p className="adm-alert">Tip: go to Listings first and choose how to start, so the sample set is replaced.</p> : null}
      <form action={saveListing} className="adm-form adm-card">
        <input type="hidden" name="id" value={p?.id || ""} />

        <h2>Basics</h2>
        <label className="adm-field adm-span2">
          <span>Title *</span>
          <input name="title" required maxLength={120} defaultValue={v("title")} placeholder="e.g. 3 BHK resale apartment, park facing" />
        </label>
        <div className="adm-cols">
          <label className="adm-field">
            <span>For</span>
            <select name="purpose" defaultValue={p?.purpose || "buy"}>
              <option value="buy">Sale (resale)</option>
              <option value="rent">Rent / lease</option>
            </select>
          </label>
          <label className="adm-field">
            <span>Segment</span>
            <select name="segment" defaultValue={p?.segment || "residential"}>
              <option value="residential">Residential</option>
              <option value="commercial">Commercial</option>
            </select>
          </label>
          <label className="adm-field">
            <span>Property type</span>
            <select name="kind" defaultValue={p?.kind || "apartment"}>
              {Object.entries(KIND_LABEL).map(([k, label]) => (
                <option key={k} value={k}>{label}</option>
              ))}
            </select>
          </label>
          <label className="adm-field">
            <span>BHK (leave empty for shops/offices/plots)</span>
            <input name="bhk" type="number" min={0} max={10} defaultValue={p?.bhk ?? ""} />
          </label>
        </div>

        <h2>Price & size</h2>
        <div className="adm-cols">
          <label className="adm-field">
            <span>Price in ₹ (full number) — rent per month for rentals</span>
            <input name="price" inputMode="numeric" defaultValue={p?.price || ""} placeholder="e.g. 16500000 or 28000" />
          </label>
          <label className="adm-field">
            <span>Area (sq.ft.; sq.yd. for plots)</span>
            <input name="sqft" inputMode="numeric" defaultValue={p?.sqft || ""} placeholder="e.g. 1595" />
          </label>
          <label className="adm-field">
            <span>Small text after price (optional)</span>
            <input name="priceSuffix" defaultValue={v("priceSuffix")} placeholder="auto: ₹ per sq.ft. or “per month”" />
          </label>
        </div>

        <h2>Location</h2>
        <div className="adm-cols">
          <label className="adm-field">
            <span>Sector / locality *</span>
            <input name="locality" required defaultValue={v("locality")} placeholder="e.g. Sector 75" />
          </label>
          <label className="adm-field">
            <span>Society / area</span>
            <input name="area" defaultValue={v("area")} placeholder="e.g. Aims Golf Avenue 1" />
          </label>
        </div>

        <h2>Details</h2>
        <div className="adm-cols">
          {(
            [
              ["status", "Status", "Ready to move"],
              ["furnishing", "Furnishing", "Semi-furnished"],
              ["floor", "Floor", "7 of 18"],
              ["facing", "Facing", "East"],
              ["parking", "Parking", "1 covered"],
              ["possession", "Possession", "Immediate"],
              ["ageOfProperty", "Age of property", "5 years"],
            ] as const
          ).map(([k, label, ph]) => (
            <label className="adm-field" key={k}>
              <span>{label}</span>
              <input name={k} defaultValue={v(k)} placeholder={ph} />
            </label>
          ))}
        </div>
        <label className="adm-field">
          <span>Description</span>
          <textarea name="desc" rows={4} defaultValue={v("desc")} />
        </label>
        <div className="adm-cols">
          <label className="adm-field">
            <span>Highlights (one per line)</span>
            <textarea name="highlights" rows={5} defaultValue={(p?.highlights || []).join("\n")} />
          </label>
          <label className="adm-field">
            <span>Amenities (one per line)</span>
            <textarea name="amenities" rows={5} defaultValue={(p?.amenities || []).join("\n")} />
          </label>
        </div>

        <h2>Photos *</h2>
        <ImageField initial={p?.images || []} uploadsEnabled={Boolean(process.env.BLOB_READ_WRITE_TOKEN)} />

        <h2>Show on website</h2>
        <label className="adm-check-row">
          <input type="checkbox" name="featured" defaultChecked={p ? p.featured : true} /> Show in “Featured properties” on the home page
        </label>
        <label className="adm-check-row">
          <input type="checkbox" name="hidden" defaultChecked={Boolean(p?.hidden)} /> Hide from the website (keep as draft)
        </label>

        <div className="adm-row">
          <button className="adm-btn adm-btn--primary">{isNew ? "Add listing" : "Save changes"}</button>
          <Link className="adm-btn" href="/admin/listings">Cancel</Link>
        </div>
      </form>
    </>
  );
}
