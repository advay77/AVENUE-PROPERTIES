import type { Metadata } from "next";
import Link from "next/link";
import { EnquiryForm } from "@/components/EnquiryForm";
import { FeaturedGrid } from "@/components/FeaturedGrid";
import { IconClock, IconHome, IconInfo, IconMail, IconPhone, IconPin, IconWa } from "@/components/icons";
import { Reviews } from "@/components/Reviews";
import { SearchConsole } from "@/components/SearchConsole";
import { WhatsAppCta } from "@/components/WhatsAppCta";
import { getGooglePlace } from "@/lib/google";
import { categories, legacyHref, localities, mapsLink, sampleGoogleReviews, telLink, waLink } from "@/lib/site";
import { getProperties, getSettings, toBusiness } from "@/lib/data";

// Re-render the home page (and re-fetch Google reviews) at most every 20 minutes.
export const revalidate = 1200;

export const metadata: Metadata = {
  title: { absolute: "Avenue Properties — Resale, Rentals & NRI Property Services in Noida, Greater Noida & NCR" },
  description:
    "Avenue Properties, serving Noida, Greater Noida and NCR: verified resale homes, seamless rentals and end-to-end NRI property management. Trusted by homeowners, tenants and NRI investors worldwide.",
  openGraph: {
    title: "Avenue Properties — Your Trusted Real Estate Partner in Noida, Greater Noida & NCR",
    description: "Verified resale homes, seamless rentals and end-to-end property management across Noida, Greater Noida and NCR — for local and global clients.",
    type: "website",
  },
};

const BUDGETS = ["Not decided yet", "Under ₹50 Lakh", "₹50 Lakh – ₹1 Crore", "₹1 Cr – ₹2 Cr", "₹2 Cr – ₹4 Cr", "Above ₹4 Cr", "Rental — monthly"];
const SOCIETIES = ["Aims Golf Avenue 1 & 2", "Gardenia Gateway", "Dasnac Jewel of Noida", "JM Aroma", "Maxblis White House", "Panchsheel Pratishtha", "Indosam 75"];
const INTENTS = ["Buy a property", "Rent a property", "Sell my property", "Rent out my property", "Manage my property (NRI)", "Lease commercial space", "Discuss interior services"];

export default async function HomePage() {
  const [google, settings, listings] = await Promise.all([
    getGooglePlace(sampleGoogleReviews.map((review) => ({ ...review, photo: "" }))),
    getSettings(),
    getProperties(),
  ]);
  const business = toBusiness(settings);
  const nri = settings.nriFamilies.trim();
  const agent: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "RealEstateAgent",
    name: "Avenue Properties",
    address: {
      "@type": "PostalAddress",
      streetAddress: business.addressLine1,
      addressLocality: "Noida",
      addressRegion: "Uttar Pradesh",
      postalCode: "201307",
      addressCountry: "IN",
    },
    telephone: business.phoneDial,
    hasMap: google.profileUrl,
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
        opens: "10:00",
        closes: "19:30",
      },
    ],
    areaServed: ["Noida", "Greater Noida", "Delhi NCR"],
  };
  if (google.live && google.rating != null && google.total != null) {
    agent.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: google.rating,
      reviewCount: google.total,
      bestRating: 5,
    };
  }
  return (
    <>
      <section className="hero">
        <div className="hero-bg" aria-hidden="true">
          <img src="https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=2000&q=72" alt="" />
        </div>
        <div className="shell hero-inner">
          <div className="hero-copy">
            <span className="eyebrow">Noida · Greater Noida · NCR</span>
            <h1>
              <HeroTitle text={settings.heroTitle} />
              <em>{settings.heroAccent}</em>
            </h1>
            <p className="hero-lede">
              {settings.heroLede}
            </p>
            <div className="hero-actions">
              <WhatsAppCta
                className="btn btn--primary btn--lg"
                label="Browse to Buy, Sell & Rent Properties"
                href={waLink("Hi Avenue Properties, I'm interested in buying / selling / renting a property. Please share details.", business)}
              >
                <IconWa /> Browse to Buy, Sell & Rent Properties
              </WhatsAppCta>
              <a className="btn btn--outline-light btn--lg" href="#contact">
                Schedule an NRI / Owner Consultation
              </a>
            </div>
            <ul className="hero-marks">
              <li className="hero-mark">
                <IconHome /> Resale & rentals
              </li>
              <li className="hero-mark">
                <a href={mapsLink()} target="_blank" rel="noopener">
                  <IconPin /> {business.utilityAddress}
                </a>
              </li>
              <li className="hero-mark">
                <IconClock /> Open all days, {business.hoursShort}
              </li>
            </ul>
          </div>
        </div>
      </section>

      <SearchConsole />

      <section className="section section--white" id="about">
        <div className="shell">
          <div className="why-layout">
            <div className="why-visual reveal">
              <img loading="lazy" src="https://images.unsplash.com/photo-1554995207-c18c203602cb?auto=format&fit=crop&w=900&q=72" alt="Residential societies in Noida" />
              <div className="why-plate">
                <strong>Serving Noida, Greater Noida &amp; NCR</strong>
                <span>On the ground for local buyers, landlords and NRI owners.</span>
              </div>
            </div>
            <div>
              <div className="sec-head reveal">
                <span className="eyebrow">About us</span>
                <h2>Rooted in Noida. Trusted Across the Globe.</h2>
              </div>
              <div style={{ display: "grid", gap: 16, color: "var(--ink-soft)", lineHeight: 1.75, fontSize: 16 }} className="reveal">
                <p>Navigating the Noida property market—especially from miles away—requires a partner who values transparency as much as you do. Serving Noida, Greater Noida and NCR, Avenue Properties is a specialized real estate consulting firm focused on residential resale, corporate and family rentals, and dedicated NRI property services.</p>
                <p>Whether you are a local buyer looking for a ready-to-move-in resale apartment, a landlord seeking verified tenants, or an NRI managing your Noida asset from overseas, we handle every detail on the ground with complete accountability, clear communication, and zero guesswork.</p>
              </div>
              <div className="int-list" style={{ marginTop: 26 }}>
                <Highlight icon="house" title="Resale & Rental Specialists" body="Deep inventory and fast turnarounds across Noida, Greater Noida and NCR." />
                <Highlight icon="globe" title="Dedicated NRI Desk" body="Complete remote property management, power-of-attorney coordination, and regular video updates." />
                <Highlight icon="shield" title="100% Verified & Transparent" body="Strict tenant background checks, clear title verification, and honest market valuations." />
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
            <Value icon="house" title="Residential Resale Advisory" body="Buy or sell ready-to-move-in apartments with confidence. We provide accurate market valuations, curated society options, transparent price negotiation, and complete transfer/registry assistance." />
            <Value icon="key" title="Hassle-Free Rentals & Leasing" body="Connecting quality tenants with the right homes. For landlords, we manage property marketing, tenant police verification, rent agreements, and smooth move-in/move-out inspections." />
            <Value icon="globe" title="Dedicated NRI Property Management" body="Own property in Noida while living abroad? We act as your trusted eyes and ears on the ground—handling everything from finding reliable tenants and routine maintenance checks to resale execution and repatriation/tax coordination guidance." />
            <Value icon="case" title="Commercial Leasing & Resale" body="High-visibility retail shops and office spaces across Noida, Greater Noida and NCR, including hubs like Spectrum Metro, tailored for steady rental yields and capital growth." />
            <Value icon="file" title="Documentation, Legal & Loan Support" body="From builder NOCs, society transfer formalities, and registered lease deeds to home loan processing, our team ensures every piece of paperwork is compliant and stress-free." />
          </div>
        </div>
      </section>

      <section className="sell section" id="nri">
        <img className="sell-bg" loading="lazy" src="https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1800&q=70" alt="" />
        <div className="shell sell-layout">
          <div className="reveal">
            <span className="eyebrow">NRI services</span>
            <h2>Managing Property in Noida from Abroad? We’ve Got You Covered.</h2>
            <p>
              {nri ? `Over ${nri.replace(/\+$/, "")}+ NRI families` : "NRI families"} trust Avenue Properties to protect, lease, and sell their assets in Noida without needing to fly back for every step.
            </p>
            <div className="sell-actions">
              <a className="btn btn--wa btn--lg" href={waLink("Hi Avenue Properties, I am an NRI and would like to discuss my property in Noida.", business)} target="_blank" rel="noopener">
                <IconWa size={17} /> Connect with Our NRI Desk on WhatsApp
              </a>
            </div>
          </div>
          <ul className="sell-steps reveal">
            <Step n="1" title="Virtual Tours & Video Inspections" body="Live WhatsApp/Zoom walkthroughs of properties, snag checks, and periodic condition reports for your rented flat." />
            <Step n="2" title="End-to-End Leasing for NRIs" body="Vetted corporate and family tenants, digital agreement coordination, and timely handover management." />
            <Step n="3" title="Seamless Resale Execution" body="From finding genuine buyers to assisting with POA (Power of Attorney) documentation, TDS compliance, and final registry." />
            <Step n="4" title="Single Point of Contact" body="Dedicated relationship support across time zones via WhatsApp and video call." />
          </ul>
        </div>
      </section>

      <section className="section section--tint">
        <div className="shell">
          <div className="sec-head sec-head--row reveal">
            <div className="sec-head-copy">
              <span className="eyebrow">What we handle</span>
              <h2>Property categories</h2>
              <p>Every category below is handled end to end — shortlisting, site visits, price negotiation, paperwork and handover.</p>
            </div>
            <Link className="btn btn--ghost" href="/buy">
              See all listings
            </Link>
          </div>
          <div className="cat-grid">
            {categories.map((c) => (
              <Link className="cat-card reveal" href={legacyHref(c.href)} key={c.name}>
                <img loading="lazy" src={c.img} alt={c.name} />
                <span className="cat-arrow" aria-hidden="true">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                    <path d="M7 17 17 7M9 7h8v8" />
                  </svg>
                </span>
                <div className="cat-body">
                  <h3>{c.name}</h3>
                  <span>{c.sub}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--white" id="featured">
        <div className="shell">
          <div className="sec-head sec-head--row reveal">
            <div className="sec-head-copy">
              <span className="eyebrow">{listings.demo ? "Sample inventory" : "Available now"}</span>
              <h2>Featured properties</h2>
              <p>
                {listings.demo
                  ? "Illustrative listings showing how inventory will appear. Live availability, pricing and photographs are shared on request."
                  : "A selection of resale homes, rentals and commercial spaces we are handling right now. Ask us for the full, current list."}
              </p>
            </div>
            <Link className="btn btn--ghost" href="/contact">
              Ask for live availability
            </Link>
          </div>
          <FeaturedGrid properties={listings.list} />
          {listings.demo ? (
            <p className="note" style={{ marginTop: 30 }}>
              <IconInfo />
              <span>
                <strong>Demo content.</strong> The listings above are illustrative examples used to show the card layout. They are not live inventory, and no price, area or availability shown here is a verified offer. Real listings, photographs and documents replace them once inventory is supplied.
              </span>
            </p>
          ) : null}
        </div>
      </section>

      <section className="section section--tint">
        <div className="shell">
          <div className="why-layout">
            <div className="why-visual reveal">
              <img loading="lazy" src="https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=900&q=72" alt="Interior of a contemporary residence" />
              <div className="why-plate">
                <strong>Hyper-local, fully accountable</strong>
                <span>Honest advice on whether to hold, rent out, or sell.</span>
              </div>
            </div>
            <div>
              <div className="sec-head reveal">
                <span className="eyebrow">Why Avenue Properties</span>
                <h2>Why Homeowners & NRIs Trust Avenue Properties</h2>
              </div>
              <div className="value-grid">
                <Value icon="pin" title="Hyper-Local Noida & NCR Advantage" body="On the ground across Noida, Greater Noida and NCR, we know every society’s maintenance standards, actual transaction rates, and rental demand inside out." />
                <Value icon="shield" title="Strict Tenant Screening" body="We prioritize reliable, verified tenants so landlords—especially NRIs—enjoy peace of mind and timely rent." />
                <Value icon="bulb" title="Zero Hidden Agendas" body="Direct, honest advice on whether to hold, rent out, or sell based on current Noida market trends." />
                <Value icon="expand" title="Speed & Accountability" body="Fast closures backed by a strong network of active buyers, tenants, and legal professionals." />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section section--white">
        <div className="shell">
          <div className="sec-head sec-head--row reveal">
            <div className="sec-head-copy">
              <span className="eyebrow">Local area spotlight</span>
              <h2>Resale & Rental Hotspots in Sector 75, Noida</h2>
              <p>Sector 75 is one of Central Noida’s most active markets for ready-to-move-in apartments and high-demand rentals. With immediate access to the Sector 50 & Sector 76 Aqua Line Metro stations, proximity to IT corridors, top schools, hospitals, and shopping hubs like Spectrum Metro, societies here enjoy high occupancy and strong resale liquidity.</p>
            </div>
            <Link className="btn btn--ghost" href="/contact">
              Talk to a consultant
            </Link>
          </div>
          <div className="reveal" style={{ marginBottom: 30 }}>
            <p style={{ color: "var(--ink-soft)", fontWeight: 600, marginBottom: 12 }}>We actively deal in prominent Sector 75 communities including:</p>
            <ul className="society-list">
              {SOCIETIES.map((name) => (
                <li key={name}>{name}</li>
              ))}
            </ul>
          </div>
          <div className="loc-grid">
            {localities.map((l) => (
              <Link className="loc-card reveal" href={legacyHref(l.href)} key={l.name}>
                <img loading="lazy" src={l.img} alt={l.name} />
                <div className="loc-body">
                  <h3>{l.name}</h3>
                  <span>{l.sub}</span>
                  <span className="loc-meta">
                    <i className="loc-dot" aria-hidden="true" /> {l.meta}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--tint" id="reviews">
        <div className="shell">
          <div className="sec-head reveal">
            <span className="eyebrow">Reviews</span>
            <h2>What clients say on Google</h2>
            <p>Ratings and reviews come straight from the Avenue Properties Google Business Profile, so nothing here is written by us. The button opens Google’s own review box — new reviews go directly to Google.</p>
          </div>
          <Reviews place={google} />
        </div>
      </section>

      <section className="sell section" id="sell">
        <img className="sell-bg" loading="lazy" src="https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1800&q=70" alt="" />
        <div className="shell sell-layout">
          <div className="reveal">
            <span className="eyebrow">Sellers & landlords</span>
            <h2>Looking to sell or rent out your property?</h2>
            <p>Tell us what you own and where. We will give you a realistic price band for the sector, photograph and list the property, screen the enquiries that come in, run the site visits and carry the negotiation through to registry or rent agreement.</p>
            <div className="sell-actions">
              <Link className="btn btn--light btn--lg" href="/contact#list">
                List your property
              </Link>
              <a className="btn btn--wa btn--lg" href={waLink("Hi Avenue Properties, I would like to list my property.", business)} target="_blank" rel="noopener">
                <IconWa size={17} /> Send details on WhatsApp
              </a>
            </div>
          </div>
          <ol className="sell-steps reveal">
            <Step n="1" title="Share the details" body="Sector, configuration, area, floor and what you expect." />
            <Step n="2" title="Valuation & pricing" body="A price band based on what comparable units in your sector are closing at." />
            <Step n="3" title="Listing & viewings" body="Photographs, listing copy, screened enquiries and scheduled site visits." />
            <Step n="4" title="Close & paperwork" body="Negotiation, agreement, registry or rent agreement, and handover." />
          </ol>
        </div>
      </section>

      <section className="section section--tint">
        <div className="shell">
          <div className="int-layout">
            <div className="int-collage reveal">
              <div className="media">
                <img loading="lazy" src="https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=800&q=72" alt="Contemporary living room interior" />
              </div>
              <div className="media">
                <img loading="lazy" src="https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=800&q=72" alt="Modular kitchen" />
              </div>
              <div className="media">
                <img loading="lazy" src="https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=800&q=72" alt="Office meeting room interior" />
              </div>
            </div>
            <div>
              <div className="sec-head reveal">
                <span className="eyebrow">Interior services</span>
                <h2>Hand over the keys, then hand over the drawings</h2>
                <p>A separate service from the property work. If you want the flat, floor or office fitted out before you move in, we can take it from empty shell to finished.</p>
              </div>
              <div className="int-list">
                <div className="int-item reveal">
                  <span className="value-ico"><IconHome size={18} /></span>
                  <div>
                    <h3>Residential interiors</h3>
                    <p>Full-home fit-out or room by room — false ceilings, flooring, painting, lighting and furniture.</p>
                  </div>
                </div>
                <div className="int-item reveal">
                  <span className="value-ico">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 10h18M9 20v-6" /></svg>
                  </span>
                  <div>
                    <h3>Commercial & office fit-outs</h3>
                    <p>Workstation layouts, cabins, reception and conference rooms, planned around headcount and the lease terms.</p>
                  </div>
                </div>
                <div className="int-item reveal">
                  <span className="value-ico">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 9h18M9 21V9" /></svg>
                  </span>
                  <div>
                    <h3>Modular kitchens & wardrobes</h3>
                    <p>Measured, made and installed — the two things that decide how a new home actually feels to live in.</p>
                  </div>
                </div>
              </div>
              <div style={{ display: "flex", gap: 11, flexWrap: "wrap", marginTop: 26 }} className="reveal">
                <Link className="btn btn--primary btn--lg" href="/interiors">
                  See interior services
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section section--ink" id="contact">
        <div className="shell">
          <div className="contact-layout">
            <div className="reveal">
              <span className="eyebrow">Contact us</span>
              <h2 style={{ fontSize: "clamp(26px,3.6vw,44px)", fontWeight: 800, marginTop: 16 }}>Looking to Rent, Sell, or Manage Your Property in Noida?</h2>
              <p style={{ marginTop: 16, color: "rgba(255,255,255,.68)", maxWidth: "48ch", fontSize: "clamp(15px,1.4vw,17px)" }}>
                Visit our Sector 75 office or connect with us remotely from anywhere in the world.
              </p>
              <div className="info-list">
                <div className="info-row">
                  <span className="info-ico"><IconPin size={18} /></span>
                  <div>
                    <div className="k">Office</div>
                    <div className="v">
                      {business.name}
                      <br />
                      {business.addressLine1},<br />
                      {business.addressLine2}
                    </div>
                  </div>
                </div>
                <div className="info-row">
                  <span className="info-ico"><IconPhone size={18} /></span>
                  <div>
                    <div className="k">Phone / International WhatsApp</div>
                    <div className="v">
                      <a href={telLink(business)}>{business.phoneDisplay}</a>
                    </div>
                  </div>
                </div>
                {business.email ? (
                  <div className="info-row">
                    <span className="info-ico"><IconMail size={18} /></span>
                    <div>
                      <div className="k">Email</div>
                      <div className="v">
                        <a href={`mailto:${business.email}`}>{business.email}</a>
                      </div>
                    </div>
                  </div>
                ) : null}
                <div className="info-row">
                  <span className="info-ico"><IconClock size={18} /></span>
                  <div>
                    <div className="k">Consultation hours</div>
                    <div className="v">
                      {business.hours}
                      <br />
                      <small>{business.nriHoursNote}</small>
                    </div>
                  </div>
                </div>
              </div>
              <div className="contact-actions">
                <a className="btn btn--wa" href={waLink(undefined, business)} target="_blank" rel="noopener">
                  <IconWa size={17} /> Chat on WhatsApp
                </a>
                <a className="btn btn--light" href={telLink(business)}>
                  Call the office
                </a>
              </div>
              <div className="map">
                <svg className="map-grid" aria-hidden="true" width="100%" height="100%">
                  <defs>
                    <pattern id="mg" width="56" height="56" patternUnits="userSpaceOnUse">
                      <path d="M56 0H0v56" fill="none" stroke="rgba(255,255,255,.07)" strokeWidth="1" />
                    </pattern>
                  </defs>
                  <rect width="100%" height="100%" fill="url(#mg)" />
                  <path d="M0 62 H2000" stroke="rgba(255,255,255,.12)" strokeWidth="9" />
                  <path d="M330 0 V600" stroke="rgba(255,255,255,.12)" strokeWidth="7" />
                </svg>
                <a className="map-pin" href={mapsLink()} target="_blank" rel="noopener">
                  <span className="pin">
                    <IconPin size={19} />
                  </span>
                  <b>Aims Golf Avenue 1, Sector 75</b>
                  <span>Open in Google Maps →</span>
                </a>
                <span className="map-note">Map placeholder — live embed on the Contact page</span>
              </div>
            </div>
            <EnquiryForm
              idPrefix="h"
              heading="Send an enquiry"
              lede="Tell us what you need — buying, renting, selling or managing from abroad. We will call or WhatsApp you back within consultation hours."
              intentOptions={INTENTS}
              budgetOptions={BUDGETS}
              submitLabel="Send enquiry"
              consentText="I agree to be contacted by Avenue Properties about this enquiry by phone, WhatsApp or email."
              callLink
              okStrong="Enquiry received."
            />
          </div>
        </div>
      </section>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(agent).replace(/</g, "\\u003c"),
        }}
      />
    </>
  );
}

function Value({ icon, title, body }: { icon: string; title: string; body: string }) {
  return (
    <div className="value-card reveal">
      <span className="value-ico">{valueIcon(icon)}</span>
      <h3>{title}</h3>
      <p>{body}</p>
    </div>
  );
}

function Highlight({ icon, title, body }: { icon: string; title: string; body: string }) {
  return (
    <div className="int-item reveal">
      <span className="value-ico">{valueIcon(icon, 18)}</span>
      <div>
        <h3>{title}</h3>
        <p>{body}</p>
      </div>
    </div>
  );
}

function valueIcon(icon: string, size = 20) {
  if (icon === "pin") return <IconPin size={size} />;
  if (icon === "globe") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
      </svg>
    );
  }
  if (icon === "shield") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6Z" />
        <path d="m9 12 2 2 4-4" />
      </svg>
    );
  }
  if (icon === "key") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="8" cy="15" r="4" />
        <path d="m10.8 12.2 8.2-8.2M16 7l3 3M14 9l2 2" />
      </svg>
    );
  }
  if (icon === "house") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M4 20V8l8-5 8 5v12" />
        <path d="M9 20v-6h6v6" />
        <path d="M2 20h20" />
      </svg>
    );
  }
  if (icon === "expand") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M16 3h5v5M21 3l-7.5 7.5M8 21H3v-5M3 21l7.5-7.5" />
      </svg>
    );
  }
  if (icon === "file") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M14 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7Z" />
        <path d="M14 2v5h5M9 13h6M9 17h4" />
      </svg>
    );
  }
  if (icon === "case") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="3" y="8" width="18" height="13" rx="2" />
        <path d="M8 8V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v3M3 13h18" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M9 18h6M10 21h4" />
      <path d="M12 3a6 6 0 0 0-3.5 10.9c.5.4.8 1 .8 1.6h5.4c0-.6.3-1.2.8-1.6A6 6 0 0 0 12 3Z" />
    </svg>
  );
}

function Step({ n, title, body }: { n: string; title: string; body: string }) {
  return (
    <li className="sell-step">
      <b>{n}</b>
      <span>
        <strong>{title}</strong>
        {body}
      </span>
    </li>
  );
}

/** On phones, the part up to the first comma stays on one line ("…Partner in Noida,"). */
function HeroTitle({ text }: { text: string }) {
  const i = text.indexOf(", ");
  if (i < 0) return <>{text}</>;
  return (
    <>
      <span className="hero-l1">{text.slice(0, i + 1)}</span> {text.slice(i + 2)}
    </>
  );
}
