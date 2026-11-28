import { db } from "./db";

/** Running bill for an open table: everything ordered, what's been paid, what's left. */
export async function sessionSummary(sessionId: string) {
  const s = await db.tableSession.findUnique({
    where: { id: sessionId },
    include: {
      orders: { where: { status: { notIn: ["CANCELLED", "PENDING_PAYMENT"] } }, include: { items: true }, orderBy: { createdAt: "asc" } },
      payments: true,
      table: true,
    },
  });
  if (!s) return null;
  const total = s.orders.reduce((a, o) => a + o.total, 0);
  const paidOrders = s.orders.filter((o) => o.paymentStatus === "PAID").reduce((a, o) => a + o.total, 0);
  const paidShares = s.payments.filter((p) => p.status === "PAID").reduce((a, p) => a + p.amount, 0);
  const paid = Math.min(total, paidOrders + paidShares);
  return {
    id: s.id,
    status: s.status,
    table: s.table.label,
    billRequested: s.billRequested,
    waiterCalled: s.waiterCalled,
    openedAt: s.openedAt,
    total,
    paid,
    remaining: Math.max(0, total - paid),
    orders: s.orders.map((o) => ({
      id: o.id,
      number: o.number,
      status: o.status,
      total: o.total,
      items: o.items.map((i) => ({ name: i.name, quantity: i.quantity, lineTotal: i.lineTotal, spice: i.spice, note: i.note })),
    })),
  };
}

export async function getTableByToken(tenantId: string, token: string) {
  return db.diningTable.findFirst({ where: { tenantId, token, active: true }, include: { branch: true } });
}

export async function openSessionFor(tenantId: string, tableId: string) {
  return (
    (await db.tableSession.findFirst({ where: { tableId, status: "OPEN" } })) ??
    db.tableSession.create({ data: { tenantId, tableId } })
  );
}
