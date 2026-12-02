export async function Flash({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const ok = typeof sp.ok === "string" ? sp.ok : "";
  const err = typeof sp.err === "string" ? sp.err : "";
  if (err) return <p className="adm-alert adm-alert--err">{err}</p>;
  if (ok) return <p className="adm-alert adm-alert--ok">{ok}</p>;
  return null;
}
