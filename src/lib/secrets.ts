import { db } from "./db";
import { decrypt, encrypt } from "./crypto";
import type { PaymentSecrets } from "./types";

/* Tenant secrets: one encrypted blob for payment + notification keys. */

export async function getSecrets(tenantId: string): Promise<PaymentSecrets> {
  const t = await db.tenant.findUnique({ where: { id: tenantId }, select: { paymentSecrets: true } });
  if (!t?.paymentSecrets) return {};
  try {
    return JSON.parse(decrypt(t.paymentSecrets)) as PaymentSecrets;
  } catch {
    return {};
  }
}

/** Merge-and-save so payment and notification screens never erase each other's keys. */
export async function patchSecrets(tenantId: string, patch: (cur: PaymentSecrets) => PaymentSecrets) {
  const next = patch(await getSecrets(tenantId));
  await db.tenant.update({ where: { id: tenantId }, data: { paymentSecrets: encrypt(JSON.stringify(next)) } });
  return next;
}

