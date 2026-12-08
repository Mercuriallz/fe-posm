"use client";

import { use } from "react";
import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { isErrorCode, pesanError } from "@/lib/errors";
import { formatRupiah } from "@/lib/format";
import { useOutlets, useShiftSummary } from "@/lib/queries";
import { nadaSelisih, namaMetode, namaPerangkat } from "@/lib/transaksi";
import { formatWaktu } from "@/lib/waktu";
import { cn } from "@/lib/utils";

function Baris({ label, value, tebal, className }: { label: string; value: React.ReactNode; tebal?: boolean; className?: string }) {
  return (
    <div className={cn("flex items-center justify-between gap-3 py-1 text-sm", tebal && "font-semibold")}>
      <span className={tebal ? "" : "text-muted-foreground"}>{label}</span>
      <span className={className}>{value}</span>
    </div>
  );
}

export default function DetailShift({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, isLoading, isError, error } = useShiftSummary(id);
  const { data: outlets } = useOutlets();
  const tz = outlets?.find((o) => o.id === data?.shift.outletId)?.timezone ?? "Asia/Jakarta";

  const header = (
    <PageHeader
      title="Detail shift"
      description={data ? `Dibuka ${formatWaktu(data.shift.openedAt, tz)}` : "Ringkasan penjualan dan kas satu shift."}
      actions={
        <>
          {data && <Badge variant={data.shift.closedAt ? "secondary" : "default"}>{data.shift.closedAt ? "Ditutup" : "Terbuka"}</Badge>}
          <Button variant="outline" render={<Link href="/shift" />}>
            <ArrowLeftIcon /> Kembali
          </Button>
        </>
      }
    />
  );

  if (isLoading)
    return (
      <>
        {header}
        <div className="space-y-3">
          <Skeleton className="h-20 w-full rounded-xl" />
          <Skeleton className="h-48 w-full rounded-xl" />
        </div>
      </>
    );
  if (isError || !data)
    return (
      <>
        {header}
        <p className="text-sm text-destructive">{isErrorCode(error, "NOT_FOUND") ? "Shift tidak ditemukan." : pesanError(error)}</p>
      </>
    );

  const { cash, shift } = data;
  const nada = nadaSelisih(cash.difference);

  return (
    <>
      {header}
      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Jumlah order" value={data.orderCount} />
        <StatCard label="Penjualan kotor" value={formatRupiah(data.totalSales)} />
        <StatCard label={`Refund (${data.refundCount})`} value={data.refundTotal > 0 ? `-${formatRupiah(data.refundTotal)}` : formatRupiah(0)} />
        <StatCard label="Penjualan bersih" value={formatRupiah(data.netSales)} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-xl border bg-card p-4">
          <h2 className="mb-2 font-medium">Penjualan per metode bayar</h2>
          {data.payments.length === 0 ? (
            <p className="text-sm text-muted-foreground">Belum ada penjualan di shift ini.</p>
          ) : (
            data.payments.map((p) => <Baris key={p.method} label={`${namaMetode(p.method)} (${p.count} transaksi)`} value={formatRupiah(p.amount)} />)
          )}
          <div className="mt-2 border-t pt-2">
            <Baris label="Diskon" value={formatRupiah(data.discountTotal)} />
            <Baris label="Pajak" value={formatRupiah(data.taxTotal)} />
            <Baris label="Service" value={formatRupiah(data.serviceTotal)} />
          </div>
        </section>

        <section className="rounded-xl border bg-card p-4">
          <h2 className="mb-2 font-medium">Ringkasan kas</h2>
          <Baris label="Modal awal" value={formatRupiah(cash.opening)} />
          <Baris label="Penjualan tunai" value={formatRupiah(cash.sales)} />
          <Baris label="Kas masuk" value={formatRupiah(cash.in)} />
          <Baris label="Kas keluar" value={`-${formatRupiah(cash.out)}`} />
          {cash.refunds > 0 && <Baris label="Refund tunai" value={`-${formatRupiah(cash.refunds)}`} />}
          <div className="mt-1 border-t pt-1">
            <Baris label="Seharusnya di laci" value={formatRupiah(cash.expected)} tebal />
            <Baris label="Dihitung kasir" value={cash.counted === null ? "Belum ditutup" : formatRupiah(cash.counted)} />
            <Baris
              label="Selisih"
              tebal
              className={cn(nada === "kurang" && "text-destructive", nada === "lebih" && "text-amber-600 dark:text-amber-400")}
              value={
                cash.difference === null
                  ? "-"
                  : `${formatRupiah(cash.difference)}${nada === "kurang" ? " (kurang)" : nada === "lebih" ? " (lebih)" : " (pas)"}`
              }
            />
          </div>
        </section>
      </div>

      <section className="mt-4 rounded-xl border bg-card p-4">
        <h2 className="mb-2 font-medium">Kas masuk &amp; keluar</h2>
        {data.cashMovements.length === 0 ? (
          <p className="text-sm text-muted-foreground">Tidak ada kas masuk atau keluar.</p>
        ) : (
          <ul className="divide-y">
            {data.cashMovements.map((m) => (
              <li key={m.id} className="flex items-start justify-between gap-3 py-2 text-sm">
                <div className="min-w-0">
                  <div className="font-medium">{m.reason}</div>
                  <div className="text-xs text-muted-foreground">
                    {formatWaktu(m.occurredAt, tz)} · {m.user?.name ?? "Kasir tidak dikenal"}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Badge variant={m.type === "IN" ? "secondary" : "outline"}>{m.type === "IN" ? "Masuk" : "Keluar"}</Badge>
                  <span className="font-medium">{formatRupiah(m.amount)}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-4 rounded-xl border bg-card p-4">
        <h2 className="mb-2 font-medium">Info shift</h2>
        <Baris label="Dibuka oleh" value={shift.openedBy?.name ?? "Kasir tidak dikenal"} />
        <Baris label="Perangkat" value={namaPerangkat(shift.device)} />
        <Baris label="Ditutup" value={formatWaktu(shift.closedAt, tz)} />
        {shift.note && <Baris label="Catatan" value={shift.note} />}
      </section>
    </>
  );
}
