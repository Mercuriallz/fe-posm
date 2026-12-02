"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { StoreIcon } from "lucide-react";
import { NativeSelect } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/skeleton";
import { useOutlets } from "@/lib/queries";
import { selectActiveOutletId, useOutletStore } from "@/stores/outlet-store";

/** Pemilih outlet aktif. Nilai di Zustand (persist) dan disinkronkan ke `?outlet=`. */
export function OutletPicker({ className }: { className?: string }) {
  const { data: outlets, isLoading } = useOutlets();
  const active = useOutletStore(selectActiveOutletId);
  const setActive = useOutletStore((s) => s.setActiveOutlet);
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  if (isLoading) return <Skeleton className="h-9 w-40" />;
  if (!outlets?.length) return null;

  return (
    <div className={className}>
      <label className="sr-only" htmlFor="outlet-aktif">
        Outlet aktif
      </label>
      <div className="relative">
        <StoreIcon className="pointer-events-none absolute top-1/2 left-2.5 z-10 size-4 -translate-y-1/2 text-muted-foreground" />
        <NativeSelect
          id="outlet-aktif"
          className="[&_select]:pl-8"
          value={active ?? ""}
          onChange={(e) => {
            const id = e.target.value;
            setActive(id);
            const sp = new URLSearchParams(params.toString());
            sp.set("outlet", id);
            router.replace(`${pathname}?${sp.toString()}`);
          }}
        >
          {outlets.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </NativeSelect>
      </div>
    </div>
  );
}
