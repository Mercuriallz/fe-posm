"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";
import { ClockIcon, SearchIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { DataTable } from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { useCursorPagination } from "@/components/shared/use-cursor-pagination";
import type { Shift } from "@/lib/api";
import { pesanError } from "@/lib/errors";
import { formatRupiah } from "@/lib/format";
import { namaPerangkat } from "@/lib/transaksi";
import { useShifts } from "@/lib/queries";
import { useOutletAktif } from "@/lib/use-outlet-aktif";
import { formatWaktu, rentangTanggal } from "@/lib/waktu";

const LIMIT = 20;

const StatusShift = ({ s }: { s: Shift }) => (
  <Badge variant={s.closedAt ? "secondary" : "default"}>{s.closedAt ? "Ditutup" : "Terbuka"}</Badge>
);

export default function HalamanShift() {
  const router = useRouter();
  const { outletId, tz, siap } = useOutletAktif();
  const [state, setState] = useState<"" | "open" | "closed">("");
  const [dari, setDari] = useState("");
  const [sampai, setSampai] = useState("");
  const paging = useCursorPagination();

  const params = useMemo(
    () => ({
      limit: LIMIT,
      cursor: paging.cursor,
      outletId: outletId ?? undefined,
      state: state || undefined,
      ...rentangTanggal(dari, sampai, tz),
    }),
    [paging.cursor, outletId, state, dari, sampai, tz],
  );
  const { data, isLoading, isFetching, isError, error } = useShifts(params, siap);
  const adaFilter = Boolean(state || dari || sampai);
  const buka = (s: Shift) => router.push(`/shift/${s.id}`);

  const kolom: ColumnDef<Shift>[] = [
    { id: "buka", header: "Dibuka", cell: ({ row }) => formatWaktu(row.original.openedAt, tz) },
    { id: "tutup", header: "Ditutup", cell: ({ row }) => formatWaktu(row.original.closedAt, tz) },
    { id: "kasir", header: "Dibuka oleh", cell: ({ row }) => row.original.openedBy?.name ?? "Kasir tidak dikenal" },
    { id: "perangkat", header: "Perangkat", cell: ({ row }) => namaPerangkat(row.original.device) },
    { id: "modal", header: "Modal awal", cell: ({ row }) => formatRupiah(row.original.openingCash) },
    { id: "status", header: "Status", cell: ({ row }) => <StatusShift s={row.original} /> },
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
    setState("");
    setDari("");
    setSampai("");
    paging.reset();
  };

  const kosong = adaFilter ? (
    <EmptyState
      icon={SearchIcon}
      title="Shift tidak ketemu"
      description="Coba status atau rentang tanggal lain."
      action={
        <Button variant="outline" onClick={reset}>
          Hapus filter
        </Button>
      }
    />
  ) : (
    <EmptyState icon={ClockIcon} title="Belum ada shift" description="Shift muncul di sini setelah kasir membukanya di aplikasi kasir dan tersinkron." />
  );

  return (
    <>
      <PageHeader title="Shift" description="Daftar shift kasir di outlet yang sedang dipilih." />

      <div className="mb-4 grid gap-2 sm:grid-cols-[12rem_10rem_10rem]">
        <NativeSelect
          aria-label="Filter status shift"
          value={state}
          onChange={(e) => {
            setState(e.target.value as typeof state);
            paging.reset();
          }}
        >
          <option value="">Semua status</option>
          <option value="open">Terbuka</option>
          <option value="closed">Ditutup</option>
        </NativeSelect>
        <Input
          type="date"
          className="h-9"
          aria-label="Dibuka dari tanggal"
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
          aria-label="Dibuka sampai tanggal"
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
          getRowId={(s) => s.id}
          empty={kosong}
          paging={{
            page: paging.page,
            hasPrev: paging.hasPrev,
            hasNext: Boolean(data?.nextCursor),
            onPrev: paging.prev,
            onNext: () => data?.nextCursor && paging.next(data.nextCursor),
            fetching: isFetching,
          }}
          mobileCard={(s) => (
            <button type="button" onClick={() => buka(s)} className="w-full rounded-xl border bg-card p-4 text-left">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-medium">{formatWaktu(s.openedAt, tz)}</div>
                  <div className="text-xs text-muted-foreground">
                    {s.openedBy?.name ?? "Kasir tidak dikenal"} · {namaPerangkat(s.device)}
                  </div>
                </div>
                <StatusShift s={s} />
              </div>
              <div className="mt-2 text-sm text-muted-foreground">Modal awal {formatRupiah(s.openingCash)}</div>
            </button>
          )}
        />
      )}
    </>
  );
}
