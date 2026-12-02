"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { MoneyInput } from "@/components/shared/money-input";
import { api, type Outlet, type Product } from "@/lib/api";
import { pesanError } from "@/lib/errors";
import { formatRupiah } from "@/lib/format";
import { qk } from "@/lib/queries";

type Sel = { price: number | undefined; isAvailable: boolean };
const kunci = (outletId: string, variantId: string | null) => `${outletId}|${variantId ?? ""}`;

/**
 * Harga & ketersediaan per outlet (outlet x produk/varian). Harga kosong = pakai harga dasar.
 * PUT /products/:id/outlet-prices MENGGANTI seluruh daftar, jadi yang dikirim hanya baris
 * yang punya harga khusus atau ditandai tidak tersedia.
 */
export function OutletPricesCard({ product, outlets, canWrite }: { product: Product; outlets: Outlet[]; canWrite: boolean }) {
  const qc = useQueryClient();
  const [state, setState] = useState<Record<string, Sel>>(() => {
    const awal: Record<string, Sel> = {};
    for (const op of product.outletPrices ?? []) {
      awal[kunci(op.outletId, op.variantId)] = { price: op.price ?? undefined, isAvailable: op.isAvailable };
    }
    return awal;
  });

  const get = (outletId: string, variantId: string | null): Sel => state[kunci(outletId, variantId)] ?? { price: undefined, isAvailable: true };
  const set = (outletId: string, variantId: string | null, patch: Partial<Sel>) =>
    setState((s) => ({ ...s, [kunci(outletId, variantId)]: { ...get(outletId, variantId), ...patch } }));

  const baris = [{ variantId: null as string | null, label: "Produk (harga dasar)", base: product.price }, ...product.variants.map((v) => ({ variantId: v.id as string | null, label: `Varian ${v.name}`, base: v.price }))];

  const simpan = useMutation({
    mutationFn: () => {
      const prices = outlets.flatMap((o) =>
        baris.flatMap((b) => {
          const s = get(o.id, b.variantId);
          if (s.price === undefined && s.isAvailable) return [];
          return [{ outletId: o.id, variantId: b.variantId ?? undefined, price: s.price, isAvailable: s.isAvailable }];
        }),
      );
      return api.products.setOutletPrices(product.id, { prices });
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: qk.product(product.id) });
      toast.success("Harga per outlet disimpan.");
    },
    onError: (e) => toast.error(pesanError(e)),
  });

  if (outlets.length === 0) return null;

  return (
    <section className="space-y-4 rounded-xl border bg-card p-4 sm:p-6">
      <div>
        <h2 className="font-semibold">Harga & ketersediaan per outlet</h2>
        <p className="text-sm text-muted-foreground">Kosongkan harga kalau mau pakai harga dasar. Hilangkan centang kalau produk tidak dijual di outlet tertentu.</p>
      </div>
      <div className="space-y-5">
        {outlets.map((o) => (
          <div key={o.id} className="space-y-2">
            <div className="text-sm font-medium">{o.name}</div>
            <div className="divide-y rounded-lg border">
              {baris.map((b) => {
                const s = get(o.id, b.variantId);
                const idBase = `op-${o.id}-${b.variantId ?? "base"}`;
                return (
                  <div key={idBase} className="flex flex-wrap items-center gap-x-3 gap-y-2 p-3">
                    <div className="min-w-0 flex-1 basis-40">
                      <div className="truncate text-sm">{b.label}</div>
                      <div className="text-xs text-muted-foreground">Dasar {formatRupiah(b.base)}</div>
                    </div>
                    <MoneyInput
                      className="w-36"
                      aria-label={`Harga ${b.label} di ${o.name}`}
                      placeholder={String(b.base)}
                      disabled={!canWrite}
                      value={s.price}
                      onChange={(v) => set(o.id, b.variantId, { price: v })}
                    />
                    <label htmlFor={idBase} className="flex items-center gap-2 text-sm">
                      <Checkbox id={idBase} disabled={!canWrite} checked={s.isAvailable} onCheckedChange={(c) => set(o.id, b.variantId, { isAvailable: Boolean(c) })} />
                      Tersedia
                    </label>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      {canWrite && (
        <Button onClick={() => simpan.mutate()} disabled={simpan.isPending}>
          {simpan.isPending ? "Menyimpan..." : "Simpan harga outlet"}
        </Button>
      )}
    </section>
  );
}
