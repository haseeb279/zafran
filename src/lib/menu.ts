import type { Prisma } from "@prisma/client";
import { db } from "./db";
import type { L } from "./types";
import { hasSchedule, isScheduledNow } from "./schedule";

export interface OptionDTO { id: string; name: L; priceDelta: number }
export interface OptionGroupDTO { id: string; name: L; min: number; max: number; options: OptionDTO[] }
export interface MenuItemDTO {
  id: string;
  slug: string;
  categoryId: string;
  name: L;
  description: L;
  price: number;
  compareAtPrice: number | null;
  image: string | null;
  tags: string[];
  spiceLevel: number;
  calories: number | null;
  available: boolean;
  featured: boolean;
  sort: number;
  spiceAdjustable: boolean;
  /** Branch ids where it's sold out */
  unavailableAt: string[];
  /** False when its category is outside its serving hours (time-based menus) */
  categoryOpen: boolean;
  rating: { avg: number; count: number } | null;
  optionGroups: OptionGroupDTO[];
  seoTitle: L | null;
  seoDescription: L | null;
}
export interface CategoryDTO {
  id: string;
  slug: string;
  name: L;
  description: L | null;
  openNow: boolean;
  schedule: { days: number[]; fromTime: string | null; toTime: string | null } | null;
  items: MenuItemDTO[];
}

/** Can a guest add this right now (at this branch)? */
export const isOrderable = (i: MenuItemDTO, branchId?: string | null) =>
  i.available && i.categoryOpen && !(branchId && i.unavailableAt.includes(branchId));

const itemInclude = {
  optionGroups: { orderBy: { sort: "asc" }, include: { options: { orderBy: { sort: "asc" } } } },
} satisfies Prisma.MenuItemInclude;

type ItemRow = Prisma.MenuItemGetPayload<{ include: typeof itemInclude }>;

type Ratings = Map<string, { avg: number; count: number }>;

export async function getRatings(tenantId: string): Promise<Ratings> {
  const rows = await db.orderItem.groupBy({
    by: ["itemId"],
    where: { rating: { not: null }, itemId: { not: null }, order: { tenantId } },
    _avg: { rating: true },
    _count: { rating: true },
  });
  return new Map(rows.filter((r) => r.itemId && r._count.rating >= 3).map((r) => [r.itemId!, { avg: r._avg.rating ?? 0, count: r._count.rating }]));
}

export function toItemDTO(i: ItemRow, ratings?: Ratings, categoryOpen = true): MenuItemDTO {
  return {
    id: i.id,
    slug: i.slug,
    categoryId: i.categoryId,
    name: i.name as L,
    description: (i.description ?? {}) as L,
    price: i.price,
    compareAtPrice: i.compareAtPrice,
    image: i.image,
    tags: i.tags,
    spiceLevel: i.spiceLevel,
    calories: i.calories,
    available: i.available,
    featured: i.featured,
    sort: i.sort,
    spiceAdjustable: i.spiceAdjustable,
    unavailableAt: i.unavailableAt,
    categoryOpen,
    rating: ratings?.get(i.id) ?? null,
    seoTitle: (i.seoTitle ?? null) as L | null,
    seoDescription: (i.seoDescription ?? null) as L | null,
    optionGroups: i.optionGroups.map((g) => ({
      id: g.id,
      name: g.name as L,
      min: g.min,
      max: g.max,
      options: g.options.map((o) => ({ id: o.id, name: o.name as L, priceDelta: o.priceDelta })),
    })),
  };
}

export async function getMenu(tenantId: string, tz: string): Promise<CategoryDTO[]> {
  const [cats, ratings] = await Promise.all([
    db.category.findMany({
      where: { tenantId, active: true },
      orderBy: [{ sort: "asc" }, { createdAt: "asc" }],
      include: { items: { orderBy: [{ sort: "asc" }, { createdAt: "asc" }], include: itemInclude } },
    }),
    getRatings(tenantId),
  ]);
  const now = new Date();
  return cats
    .filter((c) => !c.endDate || c.endDate >= new Date(now.getTime() - 864e5)) // hide finished seasonal menus
    .map((c) => {
      const openNow = isScheduledNow(c, tz, now);
      return {
        id: c.id,
        slug: c.slug,
        name: c.name as L,
        description: (c.description ?? null) as L | null,
        openNow,
        schedule: hasSchedule(c) ? { days: c.days, fromTime: c.fromTime, toTime: c.toTime } : null,
        items: c.items.map((i) => toItemDTO(i, ratings, openNow)),
      };
    })
    .filter((c) => c.items.length > 0)
    .sort((a, b) => Number(b.openNow) - Number(a.openNow));
}

export async function getFeatured(tenantId: string, tz: string, take = 6) {
  const [items, ratings] = await Promise.all([
    db.menuItem.findMany({
      where: { tenantId, featured: true, available: true, category: { active: true } },
      orderBy: [{ sort: "asc" }],
      take,
      include: { ...itemInclude, category: true },
    }),
    getRatings(tenantId),
  ]);
  return items.map((i) => toItemDTO(i, ratings, isScheduledNow(i.category, tz)));
}

export async function getItemsByIds(tenantId: string, ids: string[], tz: string) {
  const items = await db.menuItem.findMany({
    where: { tenantId, id: { in: ids }, available: true, category: { active: true } },
    include: { ...itemInclude, category: true },
  });
  const byId = new Map(items.map((i) => [i.id, i]));
  return ids.map((id) => byId.get(id)).filter((i): i is NonNullable<typeof i> => Boolean(i)).map((i) => toItemDTO(i, undefined, isScheduledNow(i.category, tz)));
}

export async function getItemBySlug(tenantId: string, slug: string, tz = "UTC") {
  const i = await db.menuItem.findUnique({
    where: { tenantId_slug: { tenantId, slug } },
    include: { ...itemInclude, category: true },
  });
  if (!i) return null;
  const ratings = await getRatings(tenantId);
  return { item: toItemDTO(i, ratings, isScheduledNow(i.category, tz)), category: { slug: i.category.slug, name: i.category.name as L } };
}
