"use client";

import type { Outlet, Timezone } from "@/lib/api";
import { useOutlets } from "@/lib/queries";
import { selectActiveOutletId, useOutletStore } from "@/stores/outlet-store";

/** Outlet aktif + zona waktunya (WIB bila belum diketahui). `siap` = id outlet sudah ada. */
export function useOutletAktif(): { outletId: string | null; outlet: Outlet | undefined; tz: Timezone; siap: boolean } {
  const outletId = useOutletStore(selectActiveOutletId);
  const { data } = useOutlets();
  const outlet = data?.find((o) => o.id === outletId);
  return { outletId, outlet, tz: outlet?.timezone ?? "Asia/Jakarta", siap: Boolean(outletId) };
}
