"use client";

import { useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { PackageIcon, PlusIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { DataTable } from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { useCursorPagination } from "@/components/shared/use-cursor-pagination";
import { formatJumlah } from "@/features/stok/stok";
import { StokMasukDialog } from "@/features/stok/stok-masuk-dialog";
import type { StockRow } from "@/lib/api";
import { pesanError } from "@/lib/errors";
import { useStocks } from "@/lib/queries";
import { useDebounced } from "@/lib/use-debounced";
import { useOutletAktif } from "@/lib/use-outlet-aktif";

type Filter = "semua" | "menipis" | "minus";

function Status({ row }: { row: StockRow }) {
  if (row.isNegative) return <Badge variant="destructive">Minus</Badge>;
  if (row.qty === 0 && row.updatedAt) return <Badge variant="destructive">Habis</Badge>;
  if (row.isLow) return <Badge variant="outline" className="border-amber-500 text-amber-600">Menipis</Badge>;
  return <span className="text-muted-foreground">{row.updatedAt ? "Aman" : "Belum dicatat"}</span>;
}

export default function HalamanStok() {
  const { outletId, outlet } = useOutletAktif();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("semua");
  const [masuk, setMasuk] = useState(false);
  const cari = useDebounced(q.trim());
  const paging = useCursorPagination();
  const stok = useStocks(
    {
      outletId: outletId ?? "",
      q: cari || undefined,
      lowStock: filter === "menipis" || undefined,
      negative: filter === "minus" || undefined,
      cursor: paging.cursor,
      limit: 20,
    },
    Boolean(outletId),
  );
  // Ganti outlet = mulai lagi dari halaman pertama (cursor outlet lama tidak berlaku).
  const [outletTerakhir, setOutletTerakhir] = useState(outletId);
  if (outletTerakhir !== outletId) {
    setOutletTerakhir(outletId);
    paging.reset();
  }

  const jumlah = (r: StockRow) => <span className={r.isNegative ? "font-medium text-destructive" : "font-medium"}>{formatJumlah(r.qty)} {r.unit}</span>;
  const batas = (r: StockRow) => (r.minStock > 0 ? `${formatJumlah(r.minStock)} ${r.unit}` : "-");
  const kolom: ColumnDef<StockRow>[] = [
    { id: "name", header: "Bahan", cell: ({ row }) => <span className="font-medium">{row.original.name}</span> },
    { id: "qty", header: "Sisa stok", cell: ({ row }) => jumlah(row.original) },
    { id: "min", header: "Batas minimum", cell: ({ row }) => batas(row.original) },
    { id: "status", header: "Status", cell: ({ row }) => <Status row={row.original} /> },
  ];

  return (
    <>
      <PageHeader
        title="Stok bahan"
        description="Saldo per outlet. Stok minus berarti penjualan melebihi stok yang tercatat: catat stok masuk yang terlewat."
        actions={
          <Button onClick={() => setMasuk(true)} disabled={!outletId}>
            <PlusIcon /> Stok masuk
          </Button>
        }
      />
      <div className="mb-4 flex flex-wrap gap-2">
        <Input
          aria-label="Cari bahan"
          placeholder="Cari bahan atau SKU"
          className="h-9 w-full sm:w-64"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            paging.reset();
          }}
        />
        <NativeSelect
          aria-label="Saring status"
          value={filter}
          onChange={(e) => {
            setFilter(e.target.value as Filter);
            paging.reset();
          }}
        >
          <option value="semua">Semua</option>
          <option value="menipis">Menipis</option>
          <option value="minus">Minus</option>
        </NativeSelect>
      </div>
      {stok.isError && <p role="alert" className="mb-3 text-sm text-destructive">{pesanError(stok.error)}</p>}
      <DataTable
        columns={kolom}
        data={stok.data?.data ?? []}
        loading={stok.isLoading}
        getRowId={(r) => r.ingredientId}
        mobileCard={(r) => (
          <div className="space-y-1 rounded-xl border bg-card p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate font-medium">{r.name}</span>
              <Status row={r} />
            </div>
            <div className="text-sm">{jumlah(r)}</div>
            <div className="text-xs text-muted-foreground">Batas minimum {batas(r)}</div>
          </div>
        )}
        paging={{
          page: paging.page,
          hasPrev: paging.hasPrev,
          hasNext: Boolean(stok.data?.nextCursor),
          onPrev: paging.prev,
          onNext: () => stok.data?.nextCursor && paging.next(stok.data.nextCursor),
          fetching: stok.isFetching,
        }}
        empty={<EmptyState icon={PackageIcon} title="Tidak ada bahan" description="Tidak ada bahan yang cocok dengan saringan ini." />}
      />
      {outletId && <StokMasukDialog key={outletId} open={masuk} onOpenChange={setMasuk} outletId={outletId} outletName={outlet?.name ?? "outlet ini"} />}
    </>
  );
}
