"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";
import { ReceiptIcon, SearchIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { DataTable } from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { useCursorPagination } from "@/components/shared/use-cursor-pagination";
import { StatusOrderBadge } from "@/features/transaksi/status-badge";
import type { OrderListItem, OrderStatus } from "@/lib/api";
import { pesanError } from "@/lib/errors";
import { formatRupiah } from "@/lib/format";
import { useOrders } from "@/lib/queries";
import { ringkasMetode } from "@/lib/transaksi";
import { useOutletAktif } from "@/lib/use-outlet-aktif";
import { useDebounced } from "@/lib/use-debounced";
import { formatWaktu, rentangTanggal } from "@/lib/waktu";

const LIMIT = 20;

export default function HalamanTransaksi() {
  const router = useRouter();
  const { outletId, tz, siap } = useOutletAktif();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<"" | OrderStatus>("");
  const [dari, setDari] = useState("");
  const [sampai, setSampai] = useState("");
  const paging = useCursorPagination();
  const qTunda = useDebounced(q.trim(), 300);

  const params = useMemo(
    () => ({
      limit: LIMIT,
      cursor: paging.cursor,
      outletId: outletId ?? undefined,
      q: qTunda || undefined,
      status: status || undefined,
      ...rentangTanggal(dari, sampai, tz),
    }),
    [paging.cursor, outletId, qTunda, status, dari, sampai, tz],
  );
  const { data, isLoading, isFetching, isError, error } = useOrders(params, siap);
  const adaFilter = Boolean(qTunda || status || dari || sampai);
  const buka = (o: OrderListItem) => router.push(`/transaksi/${o.id}`);

  const kolom: ColumnDef<OrderListItem>[] = [
    { id: "struk", header: "No. struk", cell: ({ row }) => <span className="font-medium">{row.original.receiptNo}</span> },
    { id: "waktu", header: "Waktu", cell: ({ row }) => formatWaktu(row.original.occurredAt, tz) },
    { id: "item", header: "Item", cell: ({ row }) => row.original.itemCount },
    { id: "metode", header: "Pembayaran", cell: ({ row }) => ringkasMetode(row.original.payments) },
    { id: "total", header: "Total", cell: ({ row }) => <span className="font-medium">{formatRupiah(row.original.total)}</span> },
    { id: "status", header: "Status", cell: ({ row }) => <StatusOrderBadge status={row.original.status} /> },
    {
      id: "aksi",
      header: "",
      cell: ({ row }) => (
        <Button variant="ghost" size="sm" onClick={() => buka(row.original)}>
          Lihat
        </Button>
      ),
    },
  ];

  const reset = () => {
    setQ("");
    setStatus("");
    setDari("");
    setSampai("");
    paging.reset();
  };

  const kosong = adaFilter ? (
    <EmptyState
      icon={SearchIcon}
      title="Transaksi tidak ketemu"
      description="Coba kata kunci atau rentang tanggal lain."
      action={
        <Button variant="outline" onClick={reset}>
          Hapus filter
        </Button>
      }
    />
  ) : (
    <EmptyState icon={ReceiptIcon} title="Belum ada transaksi" description="Transaksi dari aplikasi kasir akan muncul di sini setelah tersinkron." />
  );

  return (
    <>
      <PageHeader title="Riwayat transaksi" description="Transaksi di outlet yang sedang dipilih. Waktu mengikuti zona waktu outlet." />

      <div className="mb-4 grid gap-2 sm:grid-cols-[1fr_10rem_10rem_10rem]">
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="h-9 pl-8"
            placeholder="Cari nomor struk"
            aria-label="Cari nomor struk"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              paging.reset();
            }}
          />
        </div>
        <NativeSelect
          aria-label="Filter status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as typeof status);
            paging.reset();
          }}
        >
          <option value="">Semua status</option>
          <option value="COMPLETED">Selesai</option>
          <option value="REFUNDED">Di-refund</option>
          <option value="VOIDED">Dibatalkan</option>
        </NativeSelect>
        <Input
          type="date"
          className="h-9"
          aria-label="Dari tanggal"
          value={dari}
          max={sampai || undefined}
          onChange={(e) => {
            setDari(e.target.value);
            paging.reset();
          }}
        />
        <Input
          type="date"
          className="h-9"
          aria-label="Sampai tanggal"
          value={sampai}
          min={dari || undefined}
          onChange={(e) => {
            setSampai(e.target.value);
            paging.reset();
          }}
        />
      </div>

      {isError ? (
        <p className="text-sm text-destructive">{pesanError(error)}</p>
      ) : (
        <DataTable
          columns={kolom}
          data={data?.data ?? []}
          loading={isLoading || !siap}
          getRowId={(o) => o.id}
          empty={kosong}
          paging={{
            page: paging.page,
            hasPrev: paging.hasPrev,
            hasNext: Boolean(data?.nextCursor),
            onPrev: paging.prev,
            onNext: () => data?.nextCursor && paging.next(data.nextCursor),
            fetching: isFetching,
          }}
          mobileCard={(o) => (
            <button type="button" onClick={() => buka(o)} className="w-full rounded-xl border bg-card p-4 text-left">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-medium">{o.receiptNo}</div>
                  <div className="text-xs text-muted-foreground">{formatWaktu(o.occurredAt, tz)}</div>
                </div>
                <StatusOrderBadge status={o.status} />
              </div>
              <div className="mt-2 flex items-end justify-between text-sm">
                <span className="text-muted-foreground">
                  {o.itemCount} item · {ringkasMetode(o.payments)}
                </span>
                <span className="font-semibold">{formatRupiah(o.total)}</span>
              </div>
            </button>
          )}
        />
      )}
    </>
  );
}
