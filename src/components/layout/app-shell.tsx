"use client";

import { Suspense, useEffect } from "react";
import { MenuIcon, StoreIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { OutletPicker } from "@/components/shared/outlet-picker";
import { useMe } from "@/lib/queries";
import { useSessionStore } from "@/stores/session-store";
import { selectSidebarOpen, useUiStore } from "@/stores/ui-store";
import { OutletSync } from "./outlet-sync";
import { SidebarNav } from "./sidebar-nav";
import { SubscriptionBanner } from "./subscription-banner";
import { UserMenu } from "./user-menu";

function Brand() {
  const name = useSessionStore((s) => s.tenant?.name);
  return (
    <div className="flex h-14 items-center gap-2 border-b px-4">
      <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <StoreIcon className="size-4" />
      </div>
      <span className="truncate font-semibold">{name ?? "POS Merchant"}</span>
    </div>
  );
}

/** Kerangka dashboard: sidebar (desktop), drawer (HP), header dengan pemilih outlet + menu akun. */
export function AppShell({ children }: { children: React.ReactNode }) {
  const { data: me, isError } = useMe();
  const setSession = useSessionStore((s) => s.setSession);
  const open = useUiStore(selectSidebarOpen);
  const setOpen = useUiStore((s) => s.setSidebarOpen);

  // Cermin hasil /auth/me ke Zustand (info ringan: peran, langganan).
  useEffect(() => {
    if (me) setSession(me);
  }, [me, setSession]);

  const siap = Boolean(me);

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[16rem_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col border-r bg-card md:flex">
        <Brand />
        <div className="flex-1 overflow-y-auto">{siap && <SidebarNav />}</div>
      </aside>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-72 p-0 md:hidden" showCloseButton>
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <Brand />
          <div className="flex-1 overflow-y-auto">{siap && <SidebarNav />}</div>
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-col">
        <SubscriptionBanner />
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-background/95 px-3 backdrop-blur sm:px-6">
          <Button variant="ghost" size="icon" className="md:hidden" aria-label="Buka menu" onClick={() => setOpen(true)}>
            <MenuIcon />
          </Button>
          <div className="ml-auto flex items-center gap-2">
            <Suspense fallback={<Skeleton className="h-9 w-40" />}>
              <OutletPicker className="w-44 sm:w-56" />
            </Suspense>
            <UserMenu />
          </div>
        </header>
        <Suspense>
          <OutletSync />
        </Suspense>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
          {isError ? (
            <p className="text-sm text-muted-foreground">Gagal memuat data akunmu. Muat ulang halaman ya.</p>
          ) : siap ? (
            children
          ) : (
            <div className="space-y-4">
              <Skeleton className="h-8 w-48" />
              <Skeleton className="h-40 w-full" />
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
