import Link from "next/link";
import type { Dict } from "@/lib/dictionaries";
import { tr } from "@/lib/i18n";
import type { Locale, TenantView } from "@/lib/types";
import { LangSwitcher } from "./HeaderClient";

export function Footer({ tenant, locale, dict }: { tenant: TenantView; locale: Locale; dict: Dict }) {
  const c = tenant.content;
  return (
    <footer className="relative mt-32 overflow-hidden border-t border-ink/10">
      <div className="pattern absolute inset-0 opacity-[0.04]" />
      <div className="container-x relative grid gap-12 py-20 md:grid-cols-3">
        <div>
          <p className="font-display text-4xl">{tenant.name}</p>
          <p className="mt-4 max-w-xs text-sm text-muted">{tr(c.tagline, locale)}</p>
        </div>
        <div className="space-y-2 text-sm text-muted">
          <p className="eyebrow mb-4">{dict.location}</p>
          <p>{tr(c.address, locale)}</p>
          {c.phone && <p><a dir="ltr" href={`tel:${c.phone}`} className="hover:text-primary">{c.phone}</a></p>}
          {c.email && <p><a href={`mailto:${c.email}`} className="hover:text-primary">{c.email}</a></p>}
        </div>
        <div className="space-y-2 text-sm">
          <p className="eyebrow mb-4">{tenant.name}</p>
          <Link href={`/${locale}/menu`} className="block text-muted hover:text-primary">{dict.menu}</Link>
          {c.instagram && <a href={c.instagram} target="_blank" rel="noopener" className="block text-muted hover:text-primary">Instagram</a>}
          {c.whatsapp && <a href={`https://wa.me/${c.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noopener" className="block text-muted hover:text-primary">{dict.whatsapp}</a>}
        </div>
      </div>
      <div className="container-x relative flex flex-col justify-between gap-2 border-t border-ink/10 py-6 text-xs text-muted sm:flex-row">
        <p>© {new Date().getFullYear()} {tenant.name}. {dict.rights}</p>
        <LangSwitcher locales={tenant.locales} />
      </div>
    </footer>
  );
}
