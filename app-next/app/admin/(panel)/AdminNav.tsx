"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  ["/admin", "Dashboard"],
  ["/admin/leads", "Enquiries"],
  ["/admin/listings", "Listings"],
  ["/admin/visitors", "Visitors"],
  ["/admin/reviews", "Google reviews"],
  ["/admin/alerts", "WhatsApp alerts"],
  ["/admin/content", "Site content"],
  ["/admin/testimonials", "Testimonials"],
] as const;

export function AdminNav() {
  const path = usePathname();
  return (
    <nav className="adm-nav">
      {ITEMS.map(([href, label]) => {
        const on = href === "/admin" ? path === href : path.startsWith(href);
        return (
          <Link key={href} href={href} className={on ? "is-on" : undefined}>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
