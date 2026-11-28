"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ALL = ["OWNER", "MANAGER", "STAFF"];
const MGR = ["OWNER", "MANAGER"];
const OWN = ["OWNER"];

const GROUPS: { label?: string; items: { href: string; label: string; icon: string; roles: string[]; external?: boolean }[] }[] = [
  {
    items: [
      { href: "/admin", label: "Dashboard", icon: "◈", roles: ALL },
      { href: "/admin/orders", label: "Orders", icon: "◉", roles: ALL },
      { href: "/admin/kitchen", label: "Kitchen display", icon: "▣", roles: ALL, external: true },
      { href: "/admin/tables", label: "Tables & bills", icon: "⊞", roles: ALL },
      { href: "/admin/analytics", label: "Analytics", icon: "◢", roles: MGR },
    ],
  },
  {
    label: "Menu & marketing",
    items: [
      { href: "/admin/menu", label: "Menu & prices", icon: "❖", roles: ALL },
      { href: "/admin/promotions", label: "Promotions", icon: "%", roles: MGR },
      { href: "/admin/customers", label: "Customers & loyalty", icon: "✦", roles: MGR },
      { href: "/admin/content", label: "Website content", icon: "✎", roles: MGR },
      { href: "/admin/seo", label: "SEO & analytics", icon: "◎", roles: MGR },
    ],
  },
  {
    label: "Setup",
    items: [
      { href: "/admin/branches", label: "Branches", icon: "⌂", roles: OWN },
      { href: "/admin/settings", label: "Brand & ordering", icon: "✧", roles: OWN },
      { href: "/admin/payments", label: "Payments", icon: "◇", roles: OWN },
      { href: "/admin/notifications", label: "Notifications", icon: "✉", roles: OWN },
      { href: "/admin/team", label: "Team", icon: "☰", roles: OWN },
    ],
  },
];

export function AdminNav({ role }: { role: string }) {
  const path = usePathname();
  return (
    <nav className="no-scrollbar flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:gap-0 lg:overflow-y-auto lg:pb-0">
      {GROUPS.map((g, gi) => (
        <div key={gi} className="flex gap-1 lg:block lg:space-y-0.5 lg:pb-4">
          {g.label && <p className="hidden px-3 pb-1 pt-2 text-[10px] uppercase tracking-[0.2em] text-stone-500 lg:block">{g.label}</p>}
          {g.items
            .filter((i) => i.roles.includes(role))
            .map((i) => {
              const active = i.href === "/admin" ? path === "/admin" : path.startsWith(i.href);
              return (
                <Link
                  key={i.href}
                  href={i.href}
                  target={i.external ? "_blank" : undefined}
                  className={`flex items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2 text-sm transition ${active ? "bg-white/10 text-white" : "hover:bg-white/5 hover:text-white"}`}
                >
                  <span className={`w-4 text-center ${active ? "text-amber-400" : "text-stone-500"}`}>{i.icon}</span>
                  {i.label}
                  {i.external && <span className="ms-auto text-[10px] text-stone-500">↗</span>}
                </Link>
              );
            })}
        </div>
      ))}
    </nav>
  );
}
