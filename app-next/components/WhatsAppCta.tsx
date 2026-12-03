"use client";

import type { ReactNode } from "react";

/** Opens WhatsApp with a ready message and pings the owner that someone tapped it. */
export function WhatsAppCta({ href, label, className, children }: { href: string; label: string; className?: string; children: ReactNode }) {
  const ping = () => {
    try {
      fetch("/api/alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "click", label, path: location.pathname }),
        keepalive: true,
      }).catch(() => {});
    } catch {}
  };
  return (
    <a className={className} href={href} target="_blank" rel="noopener" onClick={ping}>
      {children}
    </a>
  );
}
