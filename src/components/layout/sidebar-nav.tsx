"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { selectIsOwner, useSessionStore } from "@/stores/session-store";
import { useUiStore } from "@/stores/ui-store";
import { NAV } from "./nav";

export function SidebarNav() {
  const pathname = usePathname();
  const isOwner = useSessionStore(selectIsOwner);
  const closeDrawer = useUiStore((s) => s.setSidebarOpen);

  return (
    <nav className="flex flex-col gap-5 p-3" aria-label="Menu utama">
      {NAV.map((group, gi) => {
        const items = group.items.filter((i) => isOwner || !i.ownerOnly);
        if (!items.length) return null;
        return (
          <div key={gi} className="space-y-1">
            {group.title && <div className="px-3 text-xs font-medium tracking-wide text-muted-foreground uppercase">{group.title}</div>}
            {items.map((item) => {
              const aktif = item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
              // Item induk "/produk" tidak ikut aktif saat berada di sub-menu Kategori/Modifier.
              const aktifFinal =
                item.href === "/produk" ? pathname === "/produk" || /^\/produk\/(baru|(?!kategori|modifier)[^/]+)$/.test(pathname) : aktif;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => closeDrawer(false)}
                  aria-current={aktifFinal ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                    aktifFinal ? "bg-primary/10 text-primary" : "text-foreground/80 hover:bg-muted",
                  )}
                >
                  <item.icon className="size-4" />
                  {item.label}
                </Link>
              );
            })}
          </div>
        );
      })}
    </nav>
  );
}
