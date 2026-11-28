import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { Badge, Card, Field, PageHeader, inputCls } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { tr } from "@/lib/i18n";
import type { L } from "@/lib/types";
import { addUserAction, removeUserAction } from "../../actions";

export default async function TeamAdmin() {
  const { tenant, user } = await requireAdmin(["OWNER"]);
  const users = await db.adminUser.findMany({ where: { tenantId: tenant.id }, orderBy: { createdAt: "asc" }, include: { branch: true } });
  const branches = await db.branch.findMany({ where: { tenantId: tenant.id }, orderBy: { sort: "asc" } });
  return (
    <>
      <PageHeader title="Team" subtitle="Owner: everything · Manager: menu, content, SEO, orders · Staff: orders & stock only." />
      <div className="grid max-w-5xl gap-6 lg:grid-cols-[1fr_360px]">
        <Card>
          <div className="divide-y divide-stone-100">
            {users.map((u) => (
              <div key={u.id} className="flex items-center justify-between py-3 text-sm">
                <div>
                  <p className="font-medium">{u.name}</p>
                  <p className="text-stone-500">{u.email}</p>
                </div>
                <div className="flex items-center gap-3">
                  {u.branch && <Badge tone="blue">{tr(u.branch.name as L, "en")}</Badge>}
                  <Badge tone={u.role === "OWNER" ? "amber" : "stone"}>{u.role.toLowerCase()}</Badge>
                  {u.id !== user.id && (
                    <form action={removeUserAction}>
                      <input type="hidden" name="id" value={u.id} />
                      <button className="text-xs text-red-600 hover:underline">Remove</button>
                    </form>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
        <Card title="Invite a team member">
          <ActionForm action={addUserAction} className="space-y-4">
            <Field label="Name"><input name="name" className={inputCls} /></Field>
            <Field label="Email"><input name="email" type="email" required className={inputCls} /></Field>
            <Field label="Temporary password" hint="At least 10 characters"><input name="password" type="password" required minLength={10} className={inputCls} /></Field>
            <Field label="Role">
              <select name="role" defaultValue="STAFF" className={inputCls}>
                <option value="STAFF">Staff</option>
                <option value="MANAGER">Manager</option>
                <option value="OWNER">Owner</option>
              </select>
            </Field>
            {branches.length > 1 && (
              <Field label="Branch" hint="Limits orders, kitchen and tables to one location">
                <select name="branchId" defaultValue="" className={inputCls}>
                  <option value="">All branches</option>
                  {branches.map((b) => <option key={b.id} value={b.id}>{tr(b.name as L, "en")}</option>)}
                </select>
              </Field>
            )}
            <SubmitButton>Add member</SubmitButton>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
