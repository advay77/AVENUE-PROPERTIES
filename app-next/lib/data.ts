import "server-only";
import { unstable_cache } from "next/cache";
import { getJSON } from "./store";
import { business as defaultBusiness, properties as demoProperties, testimonials as demoTestimonials, type Business, type Property, type Testimonial } from "./site";

/** Everything the owner can change from Admin → Site content / Alerts. */
export type SiteSettings = {
  phoneDisplay: string;
  phoneDial: string;
  whatsapp: string;
  /** Extra numbers shown on the contact page, one per line. */
  otherPhones: string;
  email: string;
  addressLine1: string;
  addressLine2: string;
  hours: string;
  hoursShort: string;
  nriFamilies: string;
  heroTitle: string;
  heroAccent: string;
  heroLede: string;
  visitAlerts: boolean;
  enquiryAlerts: boolean;
  callmebotPhone: string;
  callmebotKey: string;
};

export const DEFAULT_HERO = {
  heroTitle: "Your Trusted Real Estate Partner in Noida, Greater Noida & NCR —",
  heroAccent: "Built for Indian & Global Clients.",
  heroLede:
    "Verified resale homes, rentals and property management across Noida, Greater Noida & NCR. Trusted by homeowners, tenants and NRIs worldwide.",
};

export const DEFAULT_SETTINGS: SiteSettings = {
  phoneDisplay: defaultBusiness.phoneDisplay,
  phoneDial: defaultBusiness.phoneDial,
  whatsapp: defaultBusiness.whatsapp,
  otherPhones: defaultBusiness.otherPhones.join("\n"),
  email: defaultBusiness.email,
  addressLine1: defaultBusiness.addressLine1,
  addressLine2: defaultBusiness.addressLine2,
  hours: defaultBusiness.hours,
  hoursShort: defaultBusiness.hoursShort,
  nriFamilies: "",
  ...DEFAULT_HERO,
  visitAlerts: true,
  enquiryAlerts: true,
  callmebotPhone: "",
  callmebotKey: "",
};

export const SITE_TAG = "site-data";
const TTL = 3600;

/** Uncached read, for the admin panel and the alerts API. */
export async function readSettings(): Promise<SiteSettings> {
  return withDefaults(await getJSON<Partial<SiteSettings>>("settings"));
}

// Old defaults: if they were saved unchanged from the admin panel, use the current defaults instead.
const OLD_DEFAULTS: Partial<Record<keyof SiteSettings, string | string[]>> = {
  addressLine1: "Shop No. 27, Aims Golf Avenue 1",
  addressLine2: "Sector 75, Noida, Uttar Pradesh 201301",
  phoneDisplay: "+91 70119 66691",
  phoneDial: "+917011966691",
  whatsapp: "917011966691",
  heroTitle: "Your Trusted Real Estate Partner in Central Noida —",
  heroAccent: "Built for Local & Global Clients.",
  heroLede: [
    "Specializing in verified resale homes, seamless rentals, and end-to-end property management in Sector 75, Noida. Trusted by homeowners, tenants, and NRI investors worldwide.",
    "Specializing in verified resale homes, seamless rentals, and end-to-end property management across Noida, Greater Noida and NCR. Trusted by homeowners, tenants, and NRI investors worldwide.",
  ],
};

function withDefaults(saved: Partial<SiteSettings> | null): SiteSettings {
  const s = { ...(saved || {}) };
  for (const k of Object.keys(OLD_DEFAULTS) as (keyof typeof OLD_DEFAULTS)[]) {
    const old = OLD_DEFAULTS[k];
    if (typeof s[k] === "string" && (Array.isArray(old) ? old.includes(s[k] as string) : s[k] === old)) delete s[k];
  }
  return { ...DEFAULT_SETTINGS, ...s };
}

// Only the saved values are cached; defaults are merged on every render so code changes show up at once.
const getSavedSettings = unstable_cache(() => getJSON<Partial<SiteSettings>>("settings"), ["settings-saved"], { tags: [SITE_TAG], revalidate: TTL });
export const getSettings = async () => withDefaults(await getSavedSettings());

export function toBusiness(s: SiteSettings): Business {
  const utility = s.addressLine1 + ", " + s.addressLine2.replace(/,?\s*Uttar Pradesh.*$/i, "");
  return {
    ...defaultBusiness,
    phoneDisplay: s.phoneDisplay,
    phoneDial: s.phoneDial,
    whatsapp: s.whatsapp,
    otherPhones: s.otherPhones.split(/[\n,]+/).map((x) => x.trim()).filter(Boolean),
    email: s.email,
    addressLine1: s.addressLine1,
    addressLine2: s.addressLine2,
    utilityAddress: utility,
    hours: s.hours,
    hoursShort: s.hoursShort,
  };
}

export async function getBusiness(): Promise<Business> {
  return toBusiness(await getSettings());
}

/** Listings managed in the admin panel; null means "not set up yet, show the sample set". */
export async function readListings(): Promise<Property[] | null> {
  return getJSON<Property[]>("listings");
}

export const getProperties = unstable_cache(
  async (): Promise<{ list: Property[]; demo: boolean }> => {
    const saved = await readListings();
    if (saved) return { list: saved.filter((p) => !(p as Property & { hidden?: boolean }).hidden), demo: false };
    return { list: demoProperties, demo: true };
  },
  ["listings"],
  { tags: [SITE_TAG], revalidate: TTL }
);

export async function readTestimonials(): Promise<Testimonial[] | null> {
  return getJSON<Testimonial[]>("testimonials");
}

export const getTestimonials = unstable_cache(
  async (): Promise<{ list: Testimonial[]; demo: boolean }> => {
    const saved = await readTestimonials();
    if (saved && saved.length) return { list: saved, demo: false };
    return { list: demoTestimonials, demo: true };
  },
  ["testimonials"],
  { tags: [SITE_TAG], revalidate: TTL }
);
