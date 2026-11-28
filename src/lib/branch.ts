import { cache } from "react";
import { db } from "./db";
import type { DayHours, L } from "./types";

export interface BranchDTO {
  id: string;
  slug: string;
  name: L;
  address: L;
  phone: string;
  whatsapp: string | null;
  mapUrl: string | null;
  lat: number | null;
  lng: number | null;
  hours: DayHours[];
  acceptingOrders: boolean;
}

export const getBranches = cache(async (tenantId: string): Promise<BranchDTO[]> => {
  const rows = await db.branch.findMany({ where: { tenantId, active: true }, orderBy: [{ sort: "asc" }, { createdAt: "asc" }] });
  return rows.map((b) => ({
    id: b.id,
    slug: b.slug,
    name: b.name as L,
    address: (b.address ?? {}) as L,
    phone: b.phone,
    whatsapp: b.whatsapp,
    mapUrl: b.mapUrl,
    lat: b.lat,
    lng: b.lng,
    hours: (Array.isArray(b.hours) ? b.hours : []) as unknown as DayHours[],
    acceptingOrders: b.acceptingOrders,
  }));
});
