import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { IconCheck, IconClose, IconPin } from "@/components/icons";
import { Quotes } from "@/components/Quotes";
import { telLink } from "@/lib/site";
import { getBusiness, getTestimonials } from "@/lib/data";

const GLOBE = (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
  </svg>
);
const SHIELD = (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6Z" />
    <path d="m9 12 2 2 4-4" />
  </svg>
);

export const metadata: Metadata = {
  title: { absolute: "About Avenue Properties — Resale, Rentals & NRI Services, Noida, Greater Noida & NCR" },
  description:
    "Avenue Properties is a real estate consulting firm serving Noida, Greater Noida and NCR, focused on residential resale, corporate and family rentals, and dedicated NRI property services.",
};

export default async function AboutPage() {
  const [business, quotes] = await Promise.all([getBusiness(), getTestimonials()]);
  return (
    <>
      <section className="page-hero">
        <img className="ph-bg" src="https://images.unsplash.com/photo-1448630360428-65456885c650?auto=format&fit=crop&w=1800&q=70" alt="" />
        <div className="shell">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span className="sep">/</span>
            <span aria-current="page">About Us</span>
          </nav>
          <h1>Rooted in Noida. Trusted Across the Globe.</h1>
          <p className="ph-lede">A specialized real estate consulting firm serving Noida, Greater Noida and NCR — focused on residential resale, corporate and family rentals, and dedicated NRI property services.</p>
          <div className="ph-actions">
            <Link className="btn btn--primary" href="/contact">Talk to us</Link>
            <a className="btn btn--outline-light" href={telLink(business)}>Call the office</a>
          </div>
        </div>
      </section>

      <section className="section section--white">
        <div className="shell">
          <div className="why-layout">
            <div className="why-visual reveal">
              <img loading="lazy" src="https://images.unsplash.com/photo-1554995207-c18c203602cb?auto=format&fit=crop&w=900&q=72" alt="Residential street in Noida" />
              <div className="why-plate">
                <strong>Sector 75, Noida</strong>
                <span>Walk-in office, open every day, {business.hoursShort}.</span>
              </div>
            </div>
            <div>
              <div className="sec-head reveal">
                <span className="eyebrow">Who we are</span>
                <h2>Transparency, on the ground and from miles away</h2>
              </div>
              <div style={{ display: "grid", gap: 18, color: "var(--ink-soft)", lineHeight: 1.75, fontSize: 16 }} className="reveal">
                <p>Navigating the Noida property market—especially from miles away—requires a partner who values transparency as much as you do. Serving Noida, Greater Noida and NCR, Avenue Properties is a specialized real estate consulting firm focused on residential resale, corporate and family rentals, and dedicated NRI property services.</p>
                <p>Whether you are a local buyer looking for a ready-to-move-in resale apartment, a landlord seeking verified tenants, or an NRI managing your Noida asset from overseas, we handle every detail on the ground with complete accountability, clear communication, and zero guesswork.</p>
              </div>
              <div className="grid-3" style={{ marginTop: 26, gridTemplateColumns: "1fr" }}>
                <Card title="Resale & Rental Specialists" body="Deep inventory and fast turnarounds across Noida, Greater Noida and NCR." icon={<IconPin size={20} />} />
                <Card title="Dedicated NRI Desk" body="Complete remote property management, power-of-attorney coordination, and regular video updates." icon={GLOBE} />
                <Card title="100% Verified & Transparent" body="Strict tenant background checks, clear title verification, and honest market valuations." icon={SHIELD} />
              </div>
              <div className="ph-actions" style={{ marginTop: 28 }}>
                <Link className="btn btn--primary" href="/contact">Start a conversation</Link>
                <Link className="btn btn--ghost" href="/buy">Browse properties</Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section section--tint" id="services">
        <div className="shell">
          <div className="sec-head reveal">
            <span className="eyebrow">Our services</span>
            <h2>End-to-End Real Estate & NRI Advisory</h2>
          </div>
          <div className="grid-3">
            <Card title="Residential Resale Advisory" body="Buy or sell ready-to-move-in apartments with confidence. We provide accurate market valuations, curated society options, transparent price negotiation, and complete transfer/registry assistance." icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 20V8l8-5 8 5v12" /><path d="M9 20v-6h6v6" /><path d="M2 20h20" /></svg>} />
            <Card title="Hassle-Free Rentals & Leasing" body="Connecting quality tenants with the right homes. For landlords, we manage property marketing, tenant police verification, rent agreements, and smooth move-in/move-out inspections." icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="8" cy="15" r="4" /><path d="m10.8 12.2 8.2-8.2M16 7l3 3M14 9l2 2" /></svg>} />
            <Card title="Dedicated NRI Property Management" body="Own property in Noida while living abroad? We act as your trusted eyes and ears on the ground—handling everything from finding reliable tenants and routine maintenance checks to resale execution and repatriation/tax coordination guidance." icon={GLOBE} />
            <Card title="Commercial Leasing & Resale" body="High-visibility retail shops and office spaces across Noida, Greater Noida and NCR, including hubs like Spectrum Metro, tailored for steady rental yields and capital growth." icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="8" width="18" height="13" rx="2" /><path d="M8 8V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v3M3 13h18" /></svg>} />
            <Card title="Documentation, Legal & Loan Support" body="From builder NOCs, society transfer formalities, and registered lease deeds to home loan processing, our team ensures every piece of paperwork is compliant and stress-free." icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7Z" /><path d="M14 2v5h5M9 13h6M9 17h4" /></svg>} />
          </div>
        </div>
      </section>

      <section className="section section--white">
        <div className="shell">
          <div className="sec-head reveal">
            <span className="eyebrow">{quotes.demo ? "Sample testimonials" : "Testimonials"}</span>
            <h2>{quotes.demo ? "What clients would say here" : "What our clients say"}</h2>
            <p>
              {quotes.demo
                ? "Placeholder reviews, shown to demonstrate the layout. They will be replaced with real, attributed client testimonials once those are collected. Live Google reviews appear on the home page."
                : "In their own words — from buyers, landlords, tenants and NRI owners we have worked with. Live Google reviews appear on the home page."}
            </p>
          </div>
          <Quotes testimonials={quotes.list} />
        </div>
      </section>

      <section className="section section--ink section--sm">
        <div className="shell">
          <div className="sec-head reveal" style={{ marginBottom: 28 }}>
            <span className="eyebrow">Why Avenue Properties</span>
            <h2>Why Homeowners & NRIs Trust Avenue Properties</h2>
          </div>
          <div className="grid-2" style={{ gap: 14 }}>
            <Note ok title="Hyper-Local Noida & NCR Advantage" body="On the ground across Noida, Greater Noida and NCR, we know every society’s maintenance standards, actual transaction rates, and rental demand inside out." />
            <Note ok title="Strict Tenant Screening" body="We prioritize reliable, verified tenants so landlords—especially NRIs—enjoy peace of mind and timely rent." />
            <Note ok title="Zero Hidden Agendas" body="Direct, honest advice on whether to hold, rent out, or sell based on current Noida market trends." />
            <Note ok title="Speed & Accountability" body="Fast closures backed by a strong network of active buyers, tenants, and legal professionals." />
          </div>
        </div>
      </section>
    </>
  );
}

function Card({ title, body, icon, bulb }: { title: string; body: string; icon: ReactNode; bulb?: boolean }) {
  return (
    <div className="value-card reveal">
      <span className="value-ico">
        {bulb ? (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M9 18h6M10 21h4" />
            <path d="M12 3a6 6 0 0 0-3.5 10.9c.5.4.8 1 .8 1.6h5.4c0-.6.3-1.2.8-1.6A6 6 0 0 0 12 3Z" />
          </svg>
        ) : (
          icon
        )}
      </span>
      <h3>{title}</h3>
      <p>{body}</p>
    </div>
  );
}

function Note({ ok = false, title, body }: { ok?: boolean; title: string; body: string }) {
  return (
    <div className="note note--ink reveal">
      {ok ? <IconCheck size={17} /> : <IconClose />}
      <span>
        <strong style={{ color: "#fff" }}>{title}</strong>
        <br />
        {body}
      </span>
    </div>
  );
}
