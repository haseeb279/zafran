import type { Order, OrderItem } from "@prisma/client";

export function toOrderView(o: Order & { items: OrderItem[] }) {
  return {
    id: o.id,
    number: o.number,
    status: o.status,
    mode: o.mode,
    paymentMethod: o.paymentMethod,
    paymentStatus: o.paymentStatus,
    subtotal: o.subtotal,
    discount: o.discount,
    deliveryFee: o.deliveryFee,
    tax: o.tax,
    total: o.total,
    currency: o.currency,
    tableLabel: o.tableLabel,
    pointsEarned: o.pointsEarned,
    rated: Boolean(o.ratedAt),
    createdAt: o.createdAt.toISOString(),
    items: o.items.map((i) => ({
      id: i.id,
      name: i.name,
      quantity: i.quantity,
      lineTotal: i.lineTotal,
      spice: i.spice,
      note: i.note,
      options: (i.options as { name: string }[]).map((x) => x.name),
    })),
  };
}

export type OrderView = ReturnType<typeof toOrderView>;
