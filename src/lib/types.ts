import type { Tenant as DbTenant } from "@prisma/client";

export type Locale = "en" | "ar" | "ur";
/** A localised string: { en: "Biryani", ar: "برياني", ur: "بریانی" } */
export type L = Partial<Record<Locale, string>>;
export type Mode = "delivery" | "pickup" | "dine_in";

export interface Theme {
  primary: string;
  accent: string;
  background: string;
  surface: string;
  text: string;
  muted: string;
  fontDisplay: string;
  fontBody: string;
  radius: string;
  logoUrl?: string;
  faviconUrl?: string;
}

export interface DayHours {
  day: number; // 0 = Sunday
  open: string; // "12:00"
  close: string; // "00:30" (past midnight allowed)
  closed?: boolean;
}

export interface Content {
  tagline: L;
  heroTitle: L;
  heroSubtitle: L;
  heroImage?: string;
  announcement?: L;
  aboutTitle: L;
  aboutBody: L;
  aboutImage?: string;
  address: L;
  phone: string;
  whatsapp?: string;
  email?: string;
  mapUrl?: string;
  instagram?: string;
  hours: DayHours[];
}

export interface Seo {
  title: L;
  description: L;
  keywords: string[];
  cuisines: string[];
  priceRange: string;
  ogImage?: string;
  googleVerification?: string;
  gaId?: string;
  geo?: { lat: number; lng: number };
}

export interface Settings {
  modes: Mode[];
  deliveryFee: number; // minor units
  freeDeliveryOver?: number; // minor units
  minOrder: number; // minor units
  taxRate: number; // percent
  taxInclusive: boolean;
  acceptingOrders: boolean;
  prepMinutes: number;
  countryCode: string; // dialling code, e.g. "974"
  cashEnabled: boolean;
  /** Dine-in: guests pay as they order ("upfront") or once at the end ("end") */
  dineInPayment: "upfront" | "end";
  notify: NotifySettings;
  loyalty: LoyaltySettings;
}

export interface LoyaltySettings {
  enabled: boolean;
  /** Points earned per 1 whole currency unit spent (e.g. 1 pt per QAR 1) */
  pointsPerUnit: number;
  /** Value of one point in minor units (e.g. 5 = QAR 0.05) */
  pointValue: number;
  /** Minimum balance before points can be redeemed */
  minRedeem: number;
  /** Max share of the subtotal payable with points, percent */
  maxRedeemPercent: number;
}

export interface NotifySettings {
  whatsappEnabled: boolean;
  /** Staff numbers (international format) that receive new-order alerts */
  staffNumbers: string[];
  /** Approved WhatsApp template names */
  newOrderTemplate: string;
  statusTemplate: string;
  templateLanguage: string;
  /** Tell guests when their order changes status */
  notifyCustomers: boolean;
}

export type Spice = "mild" | "normal" | "spicy";
export const SPICES: Spice[] = ["mild", "normal", "spicy"];

/** Everything sensitive for a tenant, stored as one AES-256-GCM blob. */
export interface PaymentSecrets {
  stripe?: { secretKey?: string; webhookSecret?: string };
  tap?: { secretKey?: string };
  whatsapp?: { accessToken?: string; phoneNumberId?: string };
  /** Generic outbound webhook (Zapier, Make, n8n, your own server) */
  webhook?: { url?: string; signingSecret?: string };
}

export type TenantView = Omit<
  DbTenant,
  "theme" | "content" | "seo" | "settings" | "paymentSecrets" | "locales" | "defaultLocale"
> & {
  theme: Theme;
  content: Content;
  seo: Seo;
  settings: Settings;
  locales: Locale[];
  defaultLocale: Locale;
  hasPaymentKeys: boolean;
};

export const DEFAULT_THEME: Theme = {
  primary: "#C9A45C",
  accent: "#9B2F24",
  background: "#0D0A07",
  surface: "#17120D",
  text: "#F2E9DA",
  muted: "#A89A86",
  fontDisplay: "Cormorant Garamond",
  fontBody: "Manrope",
  radius: "18px",
};

export const DEFAULT_CONTENT: Content = {
  tagline: { en: "Fine dining" },
  heroTitle: { en: "Welcome" },
  heroSubtitle: { en: "" },
  aboutTitle: { en: "Our story" },
  aboutBody: { en: "" },
  address: { en: "" },
  phone: "",
  hours: [0, 1, 2, 3, 4, 5, 6].map((day) => ({ day, open: "12:00", close: "23:30" })),
};

export const DEFAULT_SEO: Seo = {
  title: { en: "" },
  description: { en: "" },
  keywords: [],
  cuisines: ["Indian", "Pakistani", "Arabic"],
  priceRange: "$$$",
};

export const DEFAULT_SETTINGS: Settings = {
  modes: ["delivery", "pickup"],
  deliveryFee: 1000,
  minOrder: 3000,
  taxRate: 0,
  taxInclusive: true,
  acceptingOrders: true,
  prepMinutes: 35,
  countryCode: "974",
  cashEnabled: true,
  dineInPayment: "end",
  notify: {
    whatsappEnabled: false,
    staffNumbers: [],
    newOrderTemplate: "new_order_alert",
    statusTemplate: "order_status_update",
    templateLanguage: "en",
    notifyCustomers: true,
  },
  loyalty: { enabled: true, pointsPerUnit: 1, pointValue: 5, minRedeem: 200, maxRedeemPercent: 50 },
};

const obj = (v: unknown) => (v && typeof v === "object" && !Array.isArray(v) ? (v as object) : {});

export function hydrateTenant(t: DbTenant): TenantView {
  const { paymentSecrets, theme, content, seo, settings, locales, defaultLocale, ...rest } = t;
  const locs = (locales.length ? locales : ["en"]) as Locale[];
  return {
    ...rest,
    theme: { ...DEFAULT_THEME, ...obj(theme) },
    content: { ...DEFAULT_CONTENT, ...obj(content) },
    seo: { ...DEFAULT_SEO, ...obj(seo) },
    settings: {
      ...DEFAULT_SETTINGS,
      ...obj(settings),
      notify: { ...DEFAULT_SETTINGS.notify, ...obj((obj(settings) as { notify?: unknown }).notify) },
      loyalty: { ...DEFAULT_SETTINGS.loyalty, ...obj((obj(settings) as { loyalty?: unknown }).loyalty) },
    },
    locales: locs,
    defaultLocale: (locs.includes(defaultLocale as Locale) ? defaultLocale : locs[0]) as Locale,
    hasPaymentKeys: Boolean(paymentSecrets),
  };
}
