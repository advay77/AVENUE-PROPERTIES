import { readSettings } from "@/lib/data";
import { resetHero, saveContent } from "../../actions";
import { Flash } from "../Flash";

type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function ContentPage({ searchParams }: { searchParams: SP }) {
  const s = await readSettings();
  return (
    <>
      <h1 className="adm-h1">Site content</h1>
      <p className="adm-muted">Changes go live on the website as soon as you save.</p>
      <Flash searchParams={searchParams} />
      <form action={saveContent} className="adm-form adm-card">
        <h2>Contact details</h2>
        <div className="adm-cols">
          <label className="adm-field"><span>Phone (as shown on the site)</span><input name="phoneDisplay" required defaultValue={s.phoneDisplay} placeholder="+91 70119 66692" /></label>
          <label className="adm-field"><span>WhatsApp number (country code, digits only)</span><input name="whatsapp" inputMode="numeric" defaultValue={s.whatsapp} placeholder="917011966692" /></label>
          <label className="adm-field"><span>Other numbers (contact page, one per line)</span><textarea name="otherPhones" rows={3} defaultValue={s.otherPhones} placeholder={"+91 70119 66691\n+91 70118 64013"} /></label>
          <label className="adm-field"><span>Email (leave empty to hide)</span><input name="email" type="email" defaultValue={s.email} placeholder="info@yourdomain.com" /></label>
        </div>
        <div className="adm-cols">
          <label className="adm-field"><span>Address line 1</span><input name="addressLine1" defaultValue={s.addressLine1} /></label>
          <label className="adm-field"><span>Address line 2</span><input name="addressLine2" defaultValue={s.addressLine2} /></label>
        </div>
        <div className="adm-cols">
          <label className="adm-field"><span>Hours (full)</span><input name="hours" defaultValue={s.hours} /></label>
          <label className="adm-field"><span>Hours (short, for badges)</span><input name="hoursShort" defaultValue={s.hoursShort} /></label>
        </div>

        <h2>Home page</h2>
        <label className="adm-field"><span>Headline</span><input name="heroTitle" defaultValue={s.heroTitle} /></label>
        <label className="adm-field"><span>Headline — second line (shown in red)</span><input name="heroAccent" defaultValue={s.heroAccent} /></label>
        <label className="adm-field"><span>Text under the headline</span><textarea name="heroLede" rows={3} defaultValue={s.heroLede} /></label>
        <label className="adm-field adm-narrow">
          <span>Number of NRI families served (shows “Over 150+ NRI families…”; leave empty to hide)</span>
          <input name="nriFamilies" inputMode="numeric" defaultValue={s.nriFamilies} placeholder="e.g. 150" />
        </label>
        <button className="adm-btn adm-btn--primary">Save content</button>
      </form>
      <form action={resetHero}>
        <button className="adm-link">Reset the home page headline to the default text</button>
      </form>
    </>
  );
}
