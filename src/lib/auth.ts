import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Role } from "@prisma/client";
import { db } from "./db";
import { getTenant } from "./tenant";
import { SESSION_COOKIE, verifySession } from "./session";

/** Returns the signed-in admin for THIS tenant, or null. A session from tenant A is useless on tenant B. */
export async function getAdmin() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const s = await verifySession(token);
  if (!s) return null;
  const tenant = await getTenant();
  if (s.tid !== tenant.id) return null;
  const user = await db.adminUser.findUnique({ where: { id: s.uid } });
  if (!user || user.tenantId !== tenant.id) return null;
  return { user, tenant };
}

export async function requireAdmin(roles?: Role[]) {
  const a = await getAdmin();
  if (!a) redirect("/admin/login");
  if (roles && !roles.includes(a.user.role)) redirect("/admin?denied=1");
  return a;
}
