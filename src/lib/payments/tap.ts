// Tap Payments — GCC gateway (Qatar, UAE, KSA, Kuwait, Bahrain, Oman): cards, Apple Pay, KNET, mada, Benefit, NAPS.
import { fractionDigits } from "../money";
import type { PaymentProvider } from "./index";

const API = "https://api.tap.company/v2";

async function tap<T>(path: string, key: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", accept: "application/json" },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Tap ${res.status}: ${await res.text()}`);
  return res.json() as Promise<T>;
}

export const tapProvider: PaymentProvider = {
  id: "tap",
  label: "Tap Payments",
  isConfigured: (s) => Boolean(s.tap?.secretKey),

  async createCharge(a) {
    const cc = a.tenant.settings.countryCode;
    const digits = (a.customer.phone ?? "").replace(/\D/g, "");
    const number = digits.startsWith(cc) ? digits.slice(cc.length) : digits;
    const [first, ...rest] = a.customer.name.trim().split(/\s+/);
    const charge = await tap<{ id: string; transaction: { url: string } }>("/charges", a.secrets.tap!.secretKey!, {
      method: "POST",
      body: JSON.stringify({
        amount: a.amount / 10 ** fractionDigits(a.currency),
        currency: a.currency,
        threeDSecure: true,
        save_card: false,
        description: a.description,
        reference: { order: a.reference },
        metadata: a.metadata,
        customer: {
          first_name: first || "Guest",
          last_name: rest.join(" ") || undefined,
          email: a.customer.email || undefined,
          phone: number ? { country_code: cc, number } : undefined,
        },
        source: { id: "src_all" },
        post: { url: a.webhookUrl },
        redirect: { url: a.returnUrl },
      }),
    });
    return { url: charge.transaction.url, ref: charge.id };
  },

  async retrieveStatus(ref, secrets) {
    const c = await tap<{ status: string }>(`/charges/${encodeURIComponent(ref)}`, secrets.tap!.secretKey!);
    if (c.status === "CAPTURED") return "paid";
    if (["INITIATED", "IN_PROGRESS"].includes(c.status)) return "pending";
    return "failed";
  },
};
