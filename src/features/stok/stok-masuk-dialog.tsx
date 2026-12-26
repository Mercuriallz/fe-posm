"use client";

import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { PlusIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Field } from "@/components/shared/field";
import { FormDialog } from "@/components/shared/form-dialog";
import { MoneyInput } from "@/components/shared/money-input";
import { api } from "@/lib/api";
import { pesanError } from "@/lib/errors";
import { buatPemegangKunci } from "@/lib/idempotency";
import { qk, useAllIngredients } from "@/lib/queries";
import { susunStokMasuk, type BarisMasuk } from "./stok";

const kosong = (): BarisMasuk => ({ ingredientId: "", qty: "", unitCost: undefined });

export function StokMasukDialog({ open, onOpenChange, outletId, outletName }: { open: boolean; onOpenChange: (o: boolean) => void; outletId: string; outletName: string }) {
  const qc = useQueryClient();
  const bahan = useAllIngredients(open);
  const [baris, setBaris] = useState<BarisMasuk[]>([kosong()]);
  const [catatan, setCatatan] = useState("");
  const [galat, setGalat] = useState<string>();
  const kunci = useRef(buatPemegangKunci()).current;

  /** Isi berubah = aksi baru, jadi kunci idempotensi lama tidak dipakai lagi. */
  const ubah = (next: BarisMasuk[]) => {
    kunci.reset();
    setBaris(next);
  };
  const ubahBaris = (i: number, patch: Partial<BarisMasuk>) => ubah(baris.map((b, j) => (j === i ? { ...b, ...patch } : b)));

  const simpan = useMutation({
    mutationFn: (items: { ingredientId: string; qty: number; unitCost: number }[]) =>
      api.stock.stockIn({ outletId, note: catatan.trim() || undefined, items }, kunci.ambil()),
    onSuccess: () => {
      kunci.setelah();
      void qc.invalidateQueries({ queryKey: qk.stocks });
      toast.success("Stok masuk dicatat.");
      setBaris([kosong()]);
      setCatatan("");
      onOpenChange(false);
    },
    onError: (e) => {
      kunci.setelah(e);
      toast.error(pesanError(e));
    },
  });

  function submit(ev: React.FormEvent) {
    ev.preventDefault();
    const hasil = susunStokMasuk(baris);
    if ("galat" in hasil) return setGalat(hasil.galat);
    setGalat(undefined);
    simpan.mutate(hasil.items);
  }

  return (
    <FormDialog open={open} onOpenChange={onOpenChange} title="Stok masuk" description={`Menambah stok di ${outletName}.`}>
      {bahan.data && bahan.data.length === 0 ? (
        <p className="text-sm text-muted-foreground">Belum ada bahan baku. Bahan baku dan resep saat ini dibuat lewat API.</p>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          {baris.map((b, i) => {
            const unit = bahan.data?.find((x) => x.id === b.ingredientId)?.unit;
            return (
              <div key={i} className="space-y-2 rounded-lg border p-3">
                <div className="flex items-end gap-2">
                  <Field label="Bahan" htmlFor={`sm-bahan-${i}`} className="min-w-0 flex-1">
                    <NativeSelect id={`sm-bahan-${i}`} value={b.ingredientId} onChange={(e) => ubahBaris(i, { ingredientId: e.target.value })}>
                      <option value="">Pilih bahan...</option>
                      {bahan.data?.map((x) => (
                        <option key={x.id} value={x.id}>
                          {x.name} ({x.unit})
                        </option>
                      ))}
                    </NativeSelect>
                  </Field>
                  {baris.length > 1 && (
                    <Button type="button" variant="ghost" size="icon" aria-label={`Hapus baris ${i + 1}`} onClick={() => ubah(baris.filter((_, j) => j !== i))}>
                      <Trash2Icon />
                    </Button>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Field label={unit ? `Jumlah (${unit})` : "Jumlah"} htmlFor={`sm-qty-${i}`}>
                    <Input id={`sm-qty-${i}`} inputMode="decimal" autoComplete="off" className="h-9" value={b.qty} onChange={(e) => ubahBaris(i, { qty: e.target.value })} />
                  </Field>
                  <Field label={unit ? `Harga beli per ${unit}` : "Harga beli per satuan"} htmlFor={`sm-harga-${i}`}>
                    <MoneyInput id={`sm-harga-${i}`} value={b.unitCost} onChange={(v) => ubahBaris(i, { unitCost: v })} />
                  </Field>
                </div>
              </div>
            );
          })}
          <Button type="button" variant="outline" size="sm" onClick={() => ubah([...baris, kosong()])}>
            <PlusIcon /> Tambah bahan
          </Button>
          <Field label="Catatan (opsional)" htmlFor="sm-catatan">
            <Input
              id="sm-catatan"
              className="h-9"
              maxLength={300}
              value={catatan}
              onChange={(e) => {
                kunci.reset();
                setCatatan(e.target.value);
              }}
            />
          </Field>
          {galat && (
            <p role="alert" className="text-sm text-destructive">
              {galat}
            </p>
          )}
          <Button type="submit" className="w-full" size="lg" disabled={simpan.isPending || bahan.isLoading}>
            {simpan.isPending ? "Menyimpan..." : "Simpan stok masuk"}
          </Button>
        </form>
      )}
    </FormDialog>
  );
}
