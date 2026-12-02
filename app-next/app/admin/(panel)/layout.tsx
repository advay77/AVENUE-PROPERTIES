import type { ReactNode } from "react";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { storeStatus } from "@/lib/store";
import { logout } from "../actions";
import { AdminNav } from "./AdminNav";

export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  const store = storeStatus();
  return (
    <div className="adm-shell">
      <aside className="adm-side">
        <Link href="/admin" className="adm-brand">
          <img src="/logo.png" alt="" width={34} height={34} />
          <span>
            <strong>Avenue</strong>
            <small>Admin</small>
          </span>
        </Link>
        <AdminNav />
        <div className="adm-side-foot">
          <a href="/" target="_blank" rel="noopener">View website ↗</a>
          <form action={logout}>
            <button className="adm-link">Sign out</button>
          </form>
        </div>
      </aside>
      <main className="adm-main">
        {store === "none" ? (
          <p className="adm-alert adm-alert--err">
            <strong>Database not connected — changes will not be saved.</strong> In Vercel open this project → <b>Storage</b> → <b>Create Database</b> → <b>Upstash for Redis</b> (free) → connect it to this project, then redeploy.
          </p>
        ) : null}
        {store === "file" ? <p className="adm-alert">Local test mode: data is saved to a file on this computer, not the live database.</p> : null}
        {children}
      </main>
    </div>
  );
}
