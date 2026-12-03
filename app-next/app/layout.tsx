import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./fonts.css";
import "./globals.css";

// Fonts are self-hosted (public/fonts, app/fonts.css) so builds never need to reach Google Fonts.
export const metadata: Metadata = {
  title: {
    default: "Avenue Properties — Real Estate Consultancy in Noida",
    template: "%s — Avenue Properties",
  },
  description:
    "Avenue Properties is a real estate consultancy serving Noida, Greater Noida and NCR. Residential and commercial property buying, selling, renting and leasing, with valuation, documentation coordination and interior services.",
  icons: { icon: "/logo.png", apple: "/logo.png" },
};

export const viewport: Viewport = {
  themeColor: "#C91427",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <link rel="preload" href="/fonts/plus-jakarta-sans-latin.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/inter-latin.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      </head>
      <body className="no-js">
        {children}
      </body>
    </html>
  );
}
