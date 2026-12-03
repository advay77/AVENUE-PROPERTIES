import raw from "./inventory.json";
import { googleBusiness } from "./google";

export type Business = {
  name: string; addressLine1: string; addressLine2: string; utilityAddress: string; locality: string; region: string; postalCode: string;
  phoneDisplay: string; phoneDial: string; whatsapp: string; otherPhones: string[]; hours: string; hoursShort: string; nriHoursNote: string; email: string; mapsQuery: string;
};

/** Defaults. Live values come from Admin → Site content (see lib/data.ts). */
export const business: Business = {
  name: "Avenue Properties",
  addressLine1: "Shop No 27, Aims Golf Avenue 1, Plot No GH02",
  addressLine2: "Behind Spectrum Mall, Sector 75, Noida 201307",
  utilityAddress: "Shop No 27, Aims Golf Avenue 1, Plot No GH02, Behind Spectrum Mall, Sector 75, Noida 201307",
  locality: "Noida",
  region: "Uttar Pradesh",
  postalCode: "201307",
  phoneDisplay: "+91 70119 66692",
  phoneDial: "+917011966692",
  whatsapp: "917011966692",
  otherPhones: ["+91 70119 66691", "+91 70118 64013"],
  hours: "10:00 AM – 7:30 PM IST, Monday to Sunday",
  hoursShort: "10 AM – 7:30 PM",
  nriHoursNote: "Flexible video call slots available for NRI clients",
  // Fill in to show an email address on the site, e.g. "info@avenuepropertiesnoida.com".
  email: "",
  mapsQuery: "Aims Golf Avenue 1, Plot No GH02, Behind Spectrum Mall, Sector 75, Noida, Uttar Pradesh 201307",
};

export const demoMode = true;

export function telLink(b: Business = business) {
  return `tel:${b.phoneDial}`;
}

export function mapsLink() {
  return googleBusiness.mapsUrl;
}

export function waLink(message?: string, b: Business = business) {
  const msg = message || `Hi ${b.name}, I would like to discuss a property.`;
  return `https://wa.me/${b.whatsapp}?text=${encodeURIComponent(msg)}`;
}

export type Property = {
  id: string;
  title: string;
  purpose: "buy" | "rent";
  segment: "residential" | "commercial";
  kind: string;
  price: number;
  priceLabel: string;
  priceSuffix: string;
  bhk: number | null;
  sqft: number;
  sqftLabel: string;
  locality: string;
  area: string;
  status: string;
  facing: string;
  floor: string;
  parking: string;
  furnishing: string;
  possession: string;
  ageOfProperty: string;
  images: string[];
  specs: [string, string][];
  desc: string;
  highlights: string[];
  amenities: string[];
  featured: boolean;
  demo: boolean;
};

export type Category = { name: string; sub: string; img: string; href: string };
export type Locality = { name: string; sub: string; meta: string; img: string; href: string };
export type Testimonial = { id?: string; quote: string; name: string; role: string; avatar: string };
export type SampleReview = { author: string; rating: number; time: string; text: string; sample?: boolean };

export const KIND_LABEL: Record<string, string> = {
  apartment: "Apartment",
  "builder-floor": "Builder floor",
  villa: "Villa / House",
  plot: "Plot / Land",
  office: "Office",
  retail: "Retail / Showroom",
  shop: "Shop",
  warehouse: "Warehouse",
};

export const properties = raw.properties as Property[];
export const categories = raw.categories as Category[];
export const localities = raw.localities as Locality[];
export const testimonials = raw.testimonials as Testimonial[];
export const sampleGoogleReviews = raw.sampleGoogleReviews as SampleReview[];

export function legacyHref(href: string) {
  return href
    .replaceAll("property.html?id=", "/property/")
    .replaceAll("index.html", "/")
    .replaceAll("buy.html", "/buy")
    .replaceAll("rent.html", "/rent")
    .replaceAll("commercial.html", "/commercial")
    .replaceAll("interiors.html", "/interiors")
    .replaceAll("about.html", "/about")
    .replaceAll("contact.html", "/contact");
}

export function propertyHref(id: string) {
  return `/property/${id}`;
}

export function interestMessage(p: Pick<Property, "title" | "locality">) {
  return `Hi ${business.name}, I am interested in: ${p.title} (${p.locality}).`;
}
