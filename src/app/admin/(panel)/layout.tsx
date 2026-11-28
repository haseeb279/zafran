import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { logoutAction } from "../actions";
import { AdminNav } from "./nav";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const { user, tenant } = await requireAdmin();
  return (
    <div className="lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="sticky top-0 z-30 flex flex-col border-b border-stone-200 bg-stone-950 text-stone-300 lg:h-dvh lg:border-b-0">
        <div className="flex items-center justify-between px-6 py-5 lg:block">
          <div>
            <p className="text-[10px] uppercase tracking-[0.3em] text-amber-400/80">Console</p>
            <p className="mt-1 truncate font-serif text-xl text-white">{tenant.name}</p>
          </div>
          <Link href={`/${tenant.defaultLocale}`} target="_blank" className="text-xs text-stone-400 hover:text-white lg:mt-2 lg:inline-block">
            View site ↗
          </Link>
        </div>
        <AdminNav role={user.role} />
        <div className="mt-auto hidden border-t border-white/10 p-5 text-xs lg:block">
          <p className="text-white">{user.name}</p>
          <p className="text-stone-500">{user.role.toLowerCase()}</p>
          <form action={logoutAction} className="mt-3">
            <button className="text-stone-400 hover:text-white">Sign out</button>
          </form>
        </div>
      </aside>
      <main className="min-w-0 p-5 sm:p-8 lg:p-10">{children}</main>
    </div>
  );
}
