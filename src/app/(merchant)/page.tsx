"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { BoxesIcon, ClockIcon, ReceiptIcon, StoreIcon, UsersIcon } from "lucide-react";
import { BarChart } from "@/features/laporan/bar-chart";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { api } from "@/lib/api";
import { formatRupiah } from "@/lib/format";
import { labelPerubahan, persenPerubahan } from "@/lib/laporan";
import { qk, useDashboard, useOrders, useOutlets, useShifts, useStaffList } from "@/lib/queries";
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

  const dash = useDashboard();
  const d = dash.data;

  const jumlahProduk = produk.data ? `${produk.data.data.length}${produk.data.nextCursor ? "+" : ""}` : "-";

  return (
    <>
      <PageHeader
        title={`Halo, ${user?.name?.split(" ")[0] ?? ""}!`}
        description="Ringkasan penjualan hari ini. Rincian lengkap ada di menu Laporan."
        actions={
          isOwner && (
            <Button render={<Link href="/produk/baru" />}>Tambah produk</Button>
          )
        }
      />
      <section aria-label="Penjualan hari ini" className="mb-6">
        <div className="mb-3 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border bg-card p-4 sm:col-span-1">
            <div className="text-sm text-muted-foreground">Penjualan bersih hari ini</div>
            {d ? <div className="text-2xl font-semibold">{formatRupiah(d.today.net)}</div> : <Skeleton className="mt-1 h-8 w-32" />}
            {d && <div className="mt-0.5 text-xs text-muted-foreground">{labelPerubahan(persenPerubahan(d.today.net, d.yesterday.net))}</div>}
          </div>
          <div className="rounded-xl border bg-card p-4">
            <div className="text-sm text-muted-foreground">Transaksi</div>
            {d ? <div className="text-2xl font-semibold">{d.today.orders}</div> : <Skeleton className="mt-1 h-8 w-16" />}
            {d && <div className="mt-0.5 text-xs text-muted-foreground">Kemarin {d.yesterday.orders}</div>}
          </div>
          <div className="rounded-xl border bg-card p-4">
            <div className="text-sm text-muted-foreground">Rata-rata per transaksi</div>
            {d ? <div className="text-2xl font-semibold">{formatRupiah(d.today.averageOrder)}</div> : <Skeleton className="mt-1 h-8 w-28" />}
            {d && d.today.refunds > 0 && <div className="mt-0.5 text-xs text-muted-foreground">Refund hari ini {formatRupiah(d.today.refunds)}</div>}
          </div>
        </div>
        {dash.isError && <p role="alert" className="mb-3 text-sm text-destructive">Ringkasan penjualan belum bisa dimuat. Coba muat ulang halaman.</p>}
        {d && (
          <div className="grid gap-3 lg:grid-cols-3">
            <div className="rounded-xl border bg-card p-4 lg:col-span-2">
              <h2 className="mb-3 text-sm font-medium">Penjualan per jam (hari ini)</h2>
              <BarChart data={d.hourly.map((h) => ({ key: h.key, label: h.key, net: h.net, orders: h.orders }))} labelSetiap={3} />
            </div>
            <div className="rounded-xl border bg-card p-4">
              <h2 className="mb-3 text-sm font-medium">Produk terlaris hari ini</h2>
              {d.topProducts.length === 0 ? (
                <p className="text-sm text-muted-foreground">Belum ada penjualan hari ini.</p>
              ) : (
                <ol className="space-y-2 text-sm">
                  {d.topProducts.map((p, i) => (
                    <li key={p.productId} className="flex items-baseline justify-between gap-2">
                      <span className="min-w-0 truncate"><span className="text-muted-foreground">{i + 1}.</span> {p.name}</span>
                      <span className="shrink-0 text-muted-foreground">{p.quantity}x · {formatRupiah(p.amount)}</span>
                    </li>
                  ))}
                </ol>
              )}
              {d.outlets.length > 1 && (
                <>
                  <h2 className="mt-5 mb-3 text-sm font-medium">Perbandingan outlet (bersih)</h2>
                  <ul className="space-y-2 text-sm">
                    {d.outlets.map((o) => (
                      <li key={o.outletId} className="flex items-baseline justify-between gap-2">
                        <span className="min-w-0 truncate">{o.name}</span>
                        <span className="shrink-0 text-muted-foreground">{o.orders} trx · {formatRupiah(o.net)}</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          </div>
        )}
      </section>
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
