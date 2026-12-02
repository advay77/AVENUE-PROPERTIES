import { readTestimonials } from "@/lib/data";
import { deleteTestimonial, saveTestimonial } from "../../actions";
import { Flash } from "../Flash";
import { ConfirmButton } from "../ui";

type SP = Promise<Record<string, string | string[] | undefined>>;

function Fields({ t }: { t?: { id?: string; name: string; role: string; quote: string; avatar: string } }) {
  return (
    <>
      <input type="hidden" name="id" value={t?.id || ""} />
      <div className="adm-cols">
        <label className="adm-field"><span>Client name *</span><input name="name" required defaultValue={t?.name} placeholder="e.g. Rohit S." /></label>
        <label className="adm-field"><span>Who they are</span><input name="role" defaultValue={t?.role} placeholder="e.g. NRI landlord, Dubai · 3 BHK, Sector 75" /></label>
      </div>
      <label className="adm-field"><span>What they said *</span><textarea name="quote" required rows={3} defaultValue={t?.quote} /></label>
      <label className="adm-field"><span>Photo link (optional, https://…)</span><input name="avatar" defaultValue={t?.avatar} /></label>
    </>
  );
}

export default async function TestimonialsPage({ searchParams }: { searchParams: SP }) {
  const list = (await readTestimonials()) || [];
  return (
    <>
      <h1 className="adm-h1">Testimonials</h1>
      <p className="adm-muted">Shown on the About page. Until you add one, the About page shows clearly-labelled sample quotes. Only add real quotes, with the client’s permission.</p>
      <Flash searchParams={searchParams} />
      <form action={saveTestimonial} className="adm-form adm-card">
        <h2>Add a testimonial</h2>
        <Fields />
        <button className="adm-btn adm-btn--primary">Add testimonial</button>
      </form>
      {list.map((t) => (
        <details key={t.id} className="adm-card adm-details">
          <summary>
            <strong>{t.name}</strong> <span className="adm-muted">{t.role}</span>
            <p>“{t.quote}”</p>
          </summary>
          <form action={saveTestimonial} className="adm-form">
            <Fields t={t} />
            <div className="adm-row"><button className="adm-btn adm-btn--primary">Save</button></div>
          </form>
          <form action={deleteTestimonial}>
            <input type="hidden" name="id" value={t.id} />
            <ConfirmButton className="adm-link adm-link--danger" message="Delete this testimonial?">Delete</ConfirmButton>
          </form>
        </details>
      ))}
    </>
  );
}
