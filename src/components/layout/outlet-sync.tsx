"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useShallow } from "zustand/react/shallow";
import { useOutlets } from "@/lib/queries";
import { useOutletStore } from "@/stores/outlet-store";
import { selectAssignedOutletIds, selectIsOwner, useSessionStore } from "@/stores/session-store";

/**
 * Menyinkronkan outlet aktif: query `?outlet=` <-> Zustand (persist).
 * - Saat pertama muat: `?outlet=` yang valid menang (tautan bisa dibagikan), selain itu pakai pilihan tersimpan.
 * - Setelahnya: URL selalu mengikuti outlet aktif.
 * Tidak merender apa pun.
 */
export function OutletSync() {
  const { data: outlets, isSuccess } = useOutlets();
  const isOwner = useSessionStore(selectIsOwner);
  const assigned = useSessionStore(useShallow(selectAssignedOutletIds));
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const awal = useRef(true);

  useEffect(() => {
    if (!isSuccess || !outlets) return;
    // Manajer hanya boleh memilih outlet yang ditugaskan (kalau backend mengembalikan semuanya).
    const ids = outlets.map((o) => o.id).filter((id) => isOwner || assigned.length === 0 || assigned.includes(id));
    const store = useOutletStore.getState();

    if (awal.current) {
      awal.current = false;
      const dariUrl = params.get("outlet");
      if (dariUrl && ids.includes(dariUrl)) store.setActiveOutlet(dariUrl);
    }
    store.ensureValid(ids);

    const aktif = useOutletStore.getState().activeOutletId;
    if (aktif && params.get("outlet") !== aktif) {
      const sp = new URLSearchParams(params.toString());
      sp.set("outlet", aktif);
      router.replace(`${pathname}?${sp.toString()}`);
    }
  }, [isSuccess, outlets, isOwner, assigned, params, pathname, router]);

  return null;
}
