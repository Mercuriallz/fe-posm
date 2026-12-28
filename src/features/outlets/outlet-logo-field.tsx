"use client";

import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ImagePlusIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { api, type Outlet } from "@/lib/api";
import { ApiError, pesanError } from "@/lib/errors";
import { galatFoto, TIPE_FOTO } from "@/lib/foto";
import { qk } from "@/lib/queries";

/** Logo struk: diunggah langsung, terpisah dari tombol "Simpan pengaturan". */
export function OutletLogoField({ outlet }: { outlet: Outlet }) {
  const qc = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState(outlet.settings?.logoUrl);
  const [galat, setGalat] = useState<string | null>(null);

  const selesai = (o: Outlet, pesan: string) => {
    setUrl(o.settings?.logoUrl);
    setGalat(null);
    void qc.invalidateQueries({ queryKey: qk.outlets });
    toast.success(pesan);
  };
  const gagal = (e: unknown) => {
    if (e instanceof ApiError && e.status === 415) return setGalat("Isi berkas bukan gambar JPEG, PNG, atau WebP.");
    if (e instanceof ApiError && e.status === 413) return setGalat("Ukuran logo maksimal 5 MB.");
    setGalat(pesanError(e));
  };
  const unggah = useMutation({ mutationFn: (f: File) => api.outlets.uploadLogo(outlet.id, f), onSuccess: (o) => selesai(o, "Logo disimpan."), onError: gagal });
  const hapus = useMutation({ mutationFn: () => api.outlets.removeLogo(outlet.id), onSuccess: (o) => selesai(o, "Logo dihapus."), onError: gagal });
  const sibuk = unggah.isPending || hapus.isPending;

  function dipilih(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const g = galatFoto(file);
    if (g) return setGalat(g);
    setGalat(null);
    unggah.mutate(file);
  }

  return (
    <div className="space-y-2 rounded-lg border p-3">
      <div className="flex items-center gap-3">
        <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-white text-xs text-muted-foreground">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {url ? <img src={url} alt={`Logo ${outlet.name}`} className="size-full object-contain grayscale" /> : "Tanpa logo"}
        </div>
        <div className="min-w-0">
          <div className="text-sm font-medium">Logo struk</div>
          <p className="text-xs text-muted-foreground">Dicetak hitam-putih. Paling bagus: logo sederhana, gelap, latar putih atau transparan.</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <input ref={input} type="file" accept={TIPE_FOTO.join(",")} className="hidden" aria-label="Pilih logo" onChange={dipilih} />
        <Button type="button" variant="outline" size="sm" disabled={sibuk} onClick={() => input.current?.click()}>
          <ImagePlusIcon /> {unggah.isPending ? "Mengunggah..." : url ? "Ganti logo" : "Pilih logo"}
        </Button>
        {url && (
          <Button type="button" variant="ghost" size="sm" disabled={sibuk} onClick={() => hapus.mutate()}>
            <Trash2Icon /> Hapus
          </Button>
        )}
      </div>
      {galat && (
        <p role="alert" className="text-sm text-destructive">
          {galat}
        </p>
      )}
    </div>
  );
}
