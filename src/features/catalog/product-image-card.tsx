"use client";

import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ImagePlusIcon, Trash2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api, type Product } from "@/lib/api";
import { ApiError, pesanError } from "@/lib/errors";
import { galatFoto } from "@/lib/foto";
import { qk } from "@/lib/queries";
import { ProductThumb } from "./product-thumb";

/**
 * Foto produk: diunggah langsung (terpisah dari tombol Simpan form) agar isian form yang belum
 * disimpan tidak hilang. URL disimpan di state lokal dari respons server.
 */
export function ProductImageCard({ product, canWrite }: { product: Product; canWrite: boolean }) {
  const qc = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState<string | null>(product.imageUrl);
  const [galat, setGalat] = useState<string | null>(null);

  const selesai = (p: Product, pesan: string) => {
    setUrl(p.imageUrl);
    setGalat(null);
    void qc.invalidateQueries({ queryKey: qk.products });
    toast.success(pesan);
  };
  const gagal = (e: unknown) => {
    if (e instanceof ApiError && e.status === 415) return setGalat("Isi berkas bukan gambar JPEG, PNG, atau WebP.");
    if (e instanceof ApiError && e.status === 413) return setGalat("Ukuran foto maksimal 5 MB.");
    setGalat(pesanError(e));
  };

  const unggah = useMutation({
    mutationFn: (file: File) => api.products.uploadImage(product.id, file),
    onSuccess: (p) => selesai(p, "Foto produk disimpan."),
    onError: gagal,
  });
  const hapus = useMutation({
    mutationFn: () => api.products.removeImage(product.id),
    onSuccess: (p) => selesai(p, "Foto produk dihapus."),
    onError: gagal,
  });
  const sibuk = unggah.isPending || hapus.isPending;

  function dipilih(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // boleh memilih berkas yang sama lagi
    if (!file) return;
    const g = galatFoto(file);
    if (g) return setGalat(g);
    setGalat(null);
    unggah.mutate(file);
  }

  return (
    <section className="flex flex-col gap-4 rounded-xl border bg-card p-4 sm:flex-row sm:items-center sm:p-6">
      <ProductThumb url={url} name={product.name} className="size-28 rounded-xl" />
      <div className="min-w-0 space-y-2">
        <h2 className="font-semibold">Foto produk</h2>
        <p className="text-sm text-muted-foreground">Tampil di kasir dan daftar produk. JPEG, PNG, atau WebP, maksimal 5 MB.</p>
        {canWrite && (
          <div className="flex flex-wrap gap-2">
            <input ref={input} type="file" accept={["image/jpeg", "image/png", "image/webp"].join(",")} className="hidden" aria-label="Pilih foto produk" onChange={dipilih} />
            <Button type="button" variant="outline" disabled={sibuk} onClick={() => input.current?.click()}>
              <ImagePlusIcon /> {unggah.isPending ? "Mengunggah..." : url ? "Ganti foto" : "Pilih foto"}
            </Button>
            {url && (
              <Button type="button" variant="ghost" disabled={sibuk} onClick={() => hapus.mutate()}>
                <Trash2Icon /> {hapus.isPending ? "Menghapus..." : "Hapus foto"}
              </Button>
            )}
          </div>
        )}
        {galat && (
          <p role="alert" className="text-sm text-destructive">
            {galat}
          </p>
        )}
      </div>
    </section>
  );
}
