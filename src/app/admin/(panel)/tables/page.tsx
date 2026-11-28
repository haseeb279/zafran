import Link from "next/link";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { AutoRefresh } from "@/components/admin/AutoRefresh";
import { Badge, Card, Field, PageHeader, inputCls } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { tr } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import { sessionSummary } from "@/lib/tables";
import type { L } from "@/lib/types";
import { ackTableAction, addTablesAction, closeSessionAction, deleteTableAction, regenerateTableTokenAction } from "../../actions";

export default async function TablesAdmin({ searchParams }: { searchParams: Promise<{ branch?: string }> }) {
  const { tenant, user } = await requireAdmin();
  const { branch } = await searchParams;
  const branches = await db.branch.findMany({ where: { tenantId: tenant.id }, orderBy: { sort: "asc" } });
  const branchId = user.branchId ?? (branches.find((b) => b.id === branch) ?? branches[0])?.id;
  const canEdit = user.role !== "STAFF";

  if (!branchId) {
    return (
      <>
        <PageHeader title="Tables & bills" />
        <p className="rounded-2xl border border-dashed border-stone-300 p-12 text-center text-stone-500">
          Add a branch first. <Link href="/admin/branches" className="text-amber-700 underline">Branches →</Link>
        </p>
      </>
    );
  }

  const [tables, open] = await Promise.all([
    db.diningTable.findMany({ where: { branchId, tenantId: tenant.id }, orderBy: { createdAt: "asc" } }),
    db.tableSession.findMany({ where: { tenantId: tenant.id, status: "OPEN", table: { branchId } }, orderBy: { openedAt: "asc" } }),
  ]);
  const bills = (await Promise.all(open.map((s) => sessionSummary(s.id)))).filter(Boolean) as NonNullable<Awaited<ReturnType<typeof sessionSummary>>>[];
  const money = (v: number) => formatMoney(v, tenant.currency);
  const busy = new Map(bills.map((b) => [b.table, b]));

  return (
    <>
      <AutoRefresh latest={bills.map((b) => `${b.id}${b.billRequested}${b.waiterCalled}${b.orders.length}`).join()} seconds={15} />
      <PageHeader
        title="Tables & bills"
        subtitle={`Guests scan a table QR to order. Dine-in payment: ${tenant.settings.dineInPayment === "end" ? "pay at the end (running bill)" : "pay when ordering"} — change in Brand & ordering.`}
        actions={tables.length > 0 && <Link href={`/admin/qr?branch=${branchId}`} target="_blank" className="rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-medium hover:bg-stone-50">🖨 Print QR cards</Link>}
      />
      {branches.length > 1 && !user.branchId && (
        <div className="mb-6 flex gap-2">
          {branches.map((b) => (
            <Link key={b.id} href={`/admin/tables?branch=${b.id}`} className={`rounded-full px-4 py-2 text-sm ${b.id === branchId ? "bg-stone-900 text-white" : "bg-white text-stone-600"}`}>{tr(b.name as L, "en")}</Link>
          ))}
        </div>
      )}

      {/* Open bills */}
      <h2 className="mb-3 font-serif text-xl">Open bills</h2>
      {bills.length === 0 && <p className="mb-8 rounded-2xl border border-dashed border-stone-300 p-8 text-center text-sm text-stone-500">No tables are running a bill right now.</p>}
      <div className="mb-10 grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
        {bills.map((b) => (
          <article key={b.id} className={`rounded-2xl border-2 bg-white p-5 ${b.billRequested || b.waiterCalled ? "border-amber-500" : "border-stone-200"}`}>
            <header className="flex items-start justify-between">
              <div>
                <p className="font-serif text-3xl">Table {b.table}</p>
                <p className="text-xs text-stone-500">{b.orders.length} orders · since {new Intl.DateTimeFormat("en-GB", { timeZone: tenant.timezone, hour: "2-digit", minute: "2-digit" }).format(b.openedAt)}</p>
              </div>
              <div className="flex flex-col items-end gap-1">
                {b.waiterCalled && <Badge tone="amber">🛎 waiter</Badge>}
                {b.billRequested && <Badge tone="amber">🧾 bill requested</Badge>}
              </div>
            </header>
            <dl className="mt-4 space-y-1 text-sm">
              <div className="flex justify-between"><dt>Total</dt><dd className="tabular-nums">{money(b.total)}</dd></div>
              <div className="flex justify-between text-emerald-700"><dt>Paid online</dt><dd className="tabular-nums">{money(b.paid)}</dd></div>
              <div className="flex justify-between text-lg font-semibold"><dt>To collect</dt><dd className="tabular-nums">{money(b.remaining)}</dd></div>
            </dl>
            <div className="mt-4 flex flex-wrap gap-2">
              {(b.waiterCalled || b.billRequested) && (
                <form action={ackTableAction}>
                  <input type="hidden" name="id" value={b.id} />
                  <input type="hidden" name="what" value={b.billRequested ? "bill" : "waiter"} />
                  <button className="rounded-lg border border-stone-300 px-3 py-2 text-xs hover:bg-stone-50">Acknowledge</button>
                </form>
              )}
              <form action={closeSessionAction}>
                <input type="hidden" name="id" value={b.id} />
                <button className="rounded-lg bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-stone-800">
                  {b.remaining > 0 ? `Collected ${money(b.remaining)} · close table` : "Close table"}
                </button>
              </form>
            </div>
          </article>
        ))}
      </div>

      {/* Tables */}
      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <Card title={`Tables (${tables.length})`}>
          {tables.length === 0 && <p className="text-sm text-stone-500">No tables yet — add some on the right.</p>}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {tables.map((t) => (
              <div key={t.id} className="group relative rounded-xl border border-stone-200 p-3 text-center">
                <p className="font-serif text-2xl">{t.label}</p>
                <p className="text-xs text-stone-500">{busy.has(t.label) ? <span className="text-amber-700">● occupied</span> : "free"}{t.seats ? ` · ${t.seats} seats` : ""}</p>
                <Link href={`/${tenant.defaultLocale}/t/${t.token}`} target="_blank" className="mt-1 block text-[11px] text-amber-700 hover:underline">open as guest ↗</Link>
                {canEdit && (
                  <div className="mt-2 flex justify-center gap-2 opacity-0 transition group-hover:opacity-100">
                    <form action={regenerateTableTokenAction}><input type="hidden" name="id" value={t.id} /><button className="text-[11px] text-stone-500 hover:underline" title="Invalidates the old QR">new QR</button></form>
                    <form action={deleteTableAction}><input type="hidden" name="id" value={t.id} /><button className="text-[11px] text-red-600 hover:underline">delete</button></form>
                  </div>
                )}
              </div>
            ))}
          </div>
        </Card>
        {canEdit && (
          <Card title="Add tables">
            <ActionForm action={addTablesAction} className="space-y-4">
              <input type="hidden" name="branchId" value={branchId} />
              <Field label="Table numbers" hint="Ranges and lists work: 1-12, Patio 1-4, VIP"><input name="labels" required className={inputCls} placeholder="1-12" /></Field>
              <Field label="Seats (optional)"><input name="seats" type="number" min={1} className={inputCls} /></Field>
              <SubmitButton>Create tables</SubmitButton>
            </ActionForm>
          </Card>
        )}
      </div>
    </>
  );
}
