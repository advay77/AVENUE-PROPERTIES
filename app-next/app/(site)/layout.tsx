import type { ReactNode } from "react";
import { BusinessProvider } from "@/components/BusinessContext";
import { SiteChrome } from "@/components/SiteChrome";
import { getBusiness } from "@/lib/data";

export default async function SiteLayout({ children }: { children: ReactNode }) {
  const business = await getBusiness();
  return (
    <BusinessProvider value={business}>
      <SiteChrome>{children}</SiteChrome>
    </BusinessProvider>
  );
}
