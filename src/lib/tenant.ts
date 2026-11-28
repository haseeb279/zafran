import { cache } from "react";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { db } from "./db";
import { hydrateTenant } from "./types";

export async function getHost() {
  const h = await headers();
  return (h.get("x-forwarded-host") ?? h.get("host") ?? "").split(",")[0].split(":")[0].trim().toLowerCase();
}

export async function getBaseUrl() {
  const h = await headers();
  const host = (h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000").split(",")[0].trim();
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
  return `${proto}://${host}`;
}

/**
 * Resolves the tenant for the current request:
 *   1. exact custom domain  (dastarkhwan.qa → tenant)
 *   2. platform subdomain   (dastarkhwan.zafran.app → slug "dastarkhwan")
 *   3. DEFAULT_TENANT_SLUG  (local development)
 */
export const getTenant = cache(async () => {
  const host = await getHost();
  let tenant = (await db.domain.findUnique({ where: { host }, include: { tenant: true } }))?.tenant ?? null;

  const platform = process.env.PLATFORM_DOMAIN?.toLowerCase();
  if (!tenant && platform && host.endsWith(`.${platform}`)) {
    tenant = await db.tenant.findUnique({ where: { slug: host.slice(0, -(platform.length + 1)) } });
  }
  if (!tenant && process.env.DEFAULT_TENANT_SLUG) {
    tenant = await db.tenant.findUnique({ where: { slug: process.env.DEFAULT_TENANT_SLUG } });
  }
  if (!tenant || !tenant.active) notFound();
  return hydrateTenant(tenant);
});
