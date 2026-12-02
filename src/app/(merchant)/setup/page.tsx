"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2Icon, CircleIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/shared/page-header";
import { api } from "@/lib/api";
import { qk, useOutlets, useStaffList } from "@/lib/queries";
import { selectIsOwner, useSessionStore } from "@/stores/session-store";

/** Checklist awal. Status dihitung dari data server, bukan disimpan terpisah. */
export default function HalamanSetup() {
  const isOwner = useSessionStore(selectIsOwner);
  const produk = useQuery({ queryKey: [...qk.products, "setup"], queryFn: () => api.products.list({ limit: 1 }) });
  const outlets = useOutlets();
  const staf = useStaffList(isOwner);

  const langkah = [
    {
      judul: "Tambah produk pertama",
      keterangan: "Isi menu atau barang yang kamu jual supaya bisa dipakai di kasir.",
      selesai: (produk.data?.data.length ?? 0) > 0,
      href: "/produk/baru",
      tombol: "Tambah produk",
      memuat: produk.isLoading,
    },
    {
      judul: "Atur pajak outlet",
      keterangan: "Tentukan PPN/pajak dan biaya layanan yang muncul di struk.",
      selesai: (outlets.data ?? []).some((o) => o.settings?.taxPercent !== undefined),
      href: "/pengaturan/outlet",
      tombol: "Atur pajak",
      memuat: outlets.isLoading,
    },
    {
      judul: "Undang staf",
      keterangan: "Tambahkan manajer atau kasir dan tentukan outlet tempat mereka bertugas.",
      selesai: (staf.data?.length ?? 0) > 1,
      href: "/pengaturan/staf",
      tombol: "Tambah staf",
      memuat: staf.isLoading,
    },
  ];
  const selesai = langkah.filter((l) => l.selesai).length;

  return (
    <>
      <PageHeader title="Mulai di sini" description={`${selesai} dari ${langkah.length} langkah selesai. Santai, urutannya bebas.`} />
      <ul className="space-y-3">
        {langkah.map((l) => (
          <li key={l.judul} className="flex items-start gap-3 rounded-xl border bg-card p-4">
            {l.memuat ? (
              <Skeleton className="mt-0.5 size-5 rounded-full" />
            ) : l.selesai ? (
              <CheckCircle2Icon className="mt-0.5 size-5 shrink-0 text-primary" aria-label="Selesai" />
            ) : (
              <CircleIcon className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-label="Belum" />
            )}
            <div className="min-w-0 flex-1">
              <div className="font-medium">{l.judul}</div>
              <p className="text-sm text-muted-foreground">{l.keterangan}</p>
            </div>
            <Button variant={l.selesai ? "outline" : "default"} size="sm" render={<Link href={l.href} />}>
              {l.selesai ? "Lihat" : l.tombol}
            </Button>
          </li>
        ))}
      </ul>
    </>
  );
}
