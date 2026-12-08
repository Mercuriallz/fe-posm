"use client";

import { use, useState } from "react";
import Link from "next/link";
import { ArrowLeftIcon, SendIcon, Undo2Icon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shared/page-header";
import type { OrderDetail } from "@/lib/api";
import { isErrorCode, pesanError } from "@/lib/errors";
import { formatRupiah } from "@/lib/format";
import { useOrder, useOutlets } from "@/lib/queries";
import { namaMetode, namaPerangkat } from "@/lib/transaksi";
import { formatWaktu } from "@/lib/waktu";
import { StatusOrderBadge } from "@/features/transaksi/status-badge";
import { RefundDialog } from "@/features/transaksi/refund-dialog";
import { SendReceiptDialog } from "@/features/transaksi/send-receipt-dialog";

function Baris({ label, value, tebal, merah }: { label: string; value: React.ReactNode; tebal?: boolean; merah?: boolean }) {
  return (
    <div className={`flex items-center justify-between gap-3 py-1 text-sm ${tebal ? "font-semibold" : ""}`}>
      <span className={tebal ? "" : "text-muted-foreground"}>{label}</span>
      <span className={merah ? "text-destructive" : ""}>{value}</span>
    </div>
  );
}

function Rincian({ o }: { o: OrderDetail }) {
  const { data: outlets } = useOutlets();
  const tz = outlets?.find((x) => x.id === o.outletId)?.timezone ?? "Asia/Jakarta";
  const tunai = o.payments.filter((p) => p.method === "CASH");

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_20rem]">
      <div className="space-y-4">
        <section className="rounded-xl border bg-card p-4">
          <h2 className="mb-2 font-medium">Item</h2>
          <ul className="divide-y">
            {o.items.map((it) => (
              <li key={it.id} className="py-2 text-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-medium">
                      {it.name}
                      {it.variantName ? ` · ${it.variantName}` : ""}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {it.qty} x {formatRupiah(it.unitPrice)}
                      {it.discount > 0 && ` · diskon ${formatRupiah(it.discount)}`}
                    </div>
                    {it.modifiers.length > 0 && (
                      <div className="text-xs text-muted-foreground">
                        {it.modifiers.map((m) => (m.priceDelta ? `${m.name} (+${formatRupiah(m.priceDelta)})` : m.name)).join(", ")}
                      </div>
                    )}
                    {it.note && <div className="text-xs text-muted-foreground">Catatan: {it.note}</div>}
                  </div>
                  <div className="shrink-0 font-medium">{formatRupiah(it.lineTotal)}</div>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-xl border bg-card p-4">
          <h2 className="mb-2 font-medium">Pembayaran</h2>
          {o.payments.map((p) => (
            <div key={p.id} className="py-1 text-sm">
              <Baris label={namaMetode(p.method)} value={formatRupiah(p.amount)} />
              {p.method === "CASH" && p.cashReceived !== null && (
                <>
                  <Baris label="Uang diterima" value={formatRupiah(p.cashReceived)} />
                  <Baris label="Kembalian" value={formatRupiah(p.changeGiven)} />
                </>
              )}
            </div>
          ))}
          {tunai.length === 0 && <p className="text-xs text-muted-foreground">Tanpa pembayaran tunai.</p>}
        </section>
      </div>

      <div className="space-y-4">
        <section className="rounded-xl border bg-card p-4">
          <h2 className="mb-2 font-medium">Total</h2>
          <Baris label="Subtotal" value={formatRupiah(o.subtotal)} />
          {o.discountTotal > 0 && <Baris label="Diskon" value={`-${formatRupiah(o.discountTotal)}`} />}
          {o.serviceTotal > 0 && <Baris label="Service" value={formatRupiah(o.serviceTotal)} />}
          {o.taxTotal > 0 && <Baris label={o.taxInclusive ? "Pajak (sudah termasuk)" : "Pajak"} value={formatRupiah(o.taxTotal)} />}
          {o.roundingTotal !== 0 && <Baris label="Pembulatan" value={formatRupiah(o.roundingTotal)} />}
          <div className="mt-1 border-t pt-1">
            <Baris label="Total" value={formatRupiah(o.total)} tebal />
          </div>
        </section>

        {o.refund && (
          <section className="rounded-xl border border-destructive/40 bg-card p-4">
            <h2 className="mb-2 font-medium">Refund</h2>
            <Baris label="Jumlah" value={formatRupiah(o.refund.amount)} merah />
            {o.refund.cashAmount > 0 && <Baris label="Dikembalikan tunai" value={formatRupiah(o.refund.cashAmount)} />}
            <Baris label="Waktu" value={formatWaktu(o.refund.occurredAt, tz)} />
            <Baris label="Alasan" value={o.refund.reason} />
          </section>
        )}

        <section className="rounded-xl border bg-card p-4">
          <h2 className="mb-2 font-medium">Info</h2>
          <Baris label="Waktu" value={formatWaktu(o.occurredAt, tz)} />
          <Baris label="Kasir" value={o.cashier?.name ?? "Kasir tidak dikenal"} />
          <Baris label="Perangkat" value={namaPerangkat(o.device)} />
          {o.shiftId && (
            <Baris label="Shift" value={<Link href={`/shift/${o.shiftId}`} className="text-primary hover:underline">Lihat shift</Link>} />
          )}
          {o.note && <Baris label="Catatan" value={o.note} />}
        </section>
      </div>
    </div>
  );
}

export default function DetailTransaksi({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, isLoading, isError, error } = useOrder(id);
  const [refundOpen, setRefundOpen] = useState(false);
  const [strukOpen, setStrukOpen] = useState(false);

  return (
    <>
      <PageHeader
        title={data ? data.receiptNo : "Detail transaksi"}
        description={data ? undefined : "Rincian satu transaksi."}
        actions={
          <>
            {data && <StatusOrderBadge status={data.status} />}
            {data && (
              <Button variant="outline" onClick={() => setStrukOpen(true)}>
                <SendIcon /> Kirim struk
              </Button>
            )}
            {data?.status === "COMPLETED" && (
              <Button variant="outline" onClick={() => setRefundOpen(true)}>
                <Undo2Icon /> Refund
              </Button>
            )}
            <Button variant="outline" render={<Link href="/transaksi" />}>
              <ArrowLeftIcon /> Kembali
            </Button>
          </>
        }
      />
      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-40 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-xl" />
        </div>
      ) : isError ? (
        <p className="text-sm text-destructive">{isErrorCode(error, "NOT_FOUND") ? "Transaksi tidak ditemukan." : pesanError(error)}</p>
      ) : data ? (
        <>
          <Rincian o={data} />
          <SendReceiptDialog open={strukOpen} onOpenChange={setStrukOpen} order={data} />
          <RefundDialog open={refundOpen} onOpenChange={setRefundOpen} order={data} />
        </>
      ) : null}
    </>
  );
}
