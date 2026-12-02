"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { BoxesIcon, ClockIcon, ReceiptIcon, StoreIcon, UsersIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { api } from "@/lib/api";
import { qk, useOrders, useOutlets, useShifts, useStaffList } from "@/lib/queries";
import { labelJumlah } from "@/lib/transaksi";
import { useOutletAktif } from "@/lib/use-outlet-aktif";
import { rentangTanggal, tanggalHariIni } from "@/lib/waktu";
import { selectIsOwner, selectUser, useSessionStore } from "@/stores/session-store";

export default function Beranda() {
  const user = useSessionStore(selectUser);
  const isOwner = useSessionStore(selectIsOwner);
  const outlets = useOutlets();
  const staff = useStaffList(isOwner);
  // Hanya butuh jumlah; ambil satu halaman besar dan tampilkan "100+" jika masih ada lanjutannya.
  const produk = useQuery({ queryKey: [...qk.products, "hitung"], queryFn: () => api.products.list({ limit: 100 }) });

  const { outletId, tz, siap } = useOutletAktif();
  // Hari ini menurut zona waktu outlet aktif. Satu halaman (100) cukup; lebih dari itu ditampilkan "100+".
  const hariIni = tanggalHariIni(tz);
  const transaksi = useOrders({ limit: 100, outletId: outletId ?? undefined, status: "COMPLETED", ...rentangTanggal(hariIni, hariIni, tz) }, siap);
  const shiftTerbuka = useShifts({ limit: 100, outletId: outletId ?? undefined, state: "open" }, siap);
  const hitung = (r: { data: unknown[]; nextCursor: string | null } | undefined) => (r ? labelJumlah(r.data.length, Boolean(r.nextCursor)) : "-");

  const jumlahProduk = produk.data ? `${produk.data.data.length}${produk.data.nextCursor ? "+" : ""}` : "-";

  return (
    <>
      <PageHeader
        title={`Halo, ${user?.name?.split(" ")[0] ?? ""}!`}
        description="Ringkasan usahamu. Laporan penjualan menyusul ya."
        actions={
          isOwner && (
            <Button render={<Link href="/produk/baru" />}>Tambah produk</Button>
          )
        }
      />
      <div className="mb-3 grid gap-3 sm:grid-cols-2">
        <StatCard label="Transaksi hari ini" value={hitung(transaksi.data)} icon={ReceiptIcon} href="/transaksi" loading={!siap || transaksi.isLoading} />
        <StatCard label="Shift terbuka" value={hitung(shiftTerbuka.data)} icon={ClockIcon} href="/shift" loading={!siap || shiftTerbuka.isLoading} />
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Produk" value={jumlahProduk} icon={BoxesIcon} href="/produk" loading={produk.isLoading} />
        <StatCard label="Outlet" value={outlets.data?.length ?? "-"} icon={StoreIcon} href="/pengaturan/outlet" loading={outlets.isLoading} />
        {isOwner && <StatCard label="Staf" value={staff.data?.length ?? "-"} icon={UsersIcon} href="/pengaturan/staf" loading={staff.isLoading} />}
      </div>
    </>
  );
}
