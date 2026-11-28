import Link from "next/link";
import type { Dict } from "@/lib/dictionaries";
import type { Locale, TenantView } from "@/lib/types";
import { BranchSelect } from "./BranchSelect";
import { CartButton, HeaderShell, LangSwitcher } from "./HeaderClient";

export function Header({ tenant, locale, dict, announcement }: { tenant: TenantView; locale: Locale; dict: Dict; announcement?: string }) {
  const links = [
    { href: `/${locale}/menu`, label: dict.menu },
    { href: `/${locale}#about`, label: dict.about },
    { href: `/${locale}#visit`, label: dict.visit },
  ];
  return (
    <HeaderShell>
      {announcement && <div className="bg-primary px-4 py-2 text-center text-xs font-semibold text-bg">{announcement}</div>}
      <div className="container-x flex h-20 items-center justify-between gap-6">
        <Link href={`/${locale}`} className="flex items-center gap-3" aria-label={tenant.name}>
          {tenant.theme.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={tenant.theme.logoUrl} alt={tenant.name} className="h-10 w-auto" />
          ) : (
            <span className="font-display text-2xl tracking-wide text-ink md:text-3xl">{tenant.name}</span>
          )}
        </Link>
        <nav className="hidden items-center gap-9 text-sm text-ink/80 md:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="relative transition hover:text-primary">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <Link href={`/${locale}/menu`} className="text-sm text-ink/80 md:hidden">
            {dict.menu}
          </Link>
          <div className="hidden lg:block">
            <BranchSelect />
          </div>
          <div className="hidden sm:block">
            <LangSwitcher locales={tenant.locales} />
          </div>
          <CartButton />
        </div>
      </div>
    </HeaderShell>
  );
}
