"use client";

import { ProductThumb } from "@/features/catalog/product-thumb";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { BoxesIcon, PencilIcon, PlusIcon, SearchIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable } from "@/components/shared/data-table";
import { useCursorPagination } from "@/components/shared/use-cursor-pagination";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { api, type Product } from "@/lib/api";
import { pesanError } from "@/lib/errors";
import { formatRupiah } from "@/lib/format";
import { qk, useCategories, useProducts } from "@/lib/queries";
import { useCanWrite } from "@/lib/use-can-write";
import { useDebounced } from "@/lib/use-debounced";

const LIMIT = 20;

export default function HalamanProduk() {
  const canWrite = useCanWrite();
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [kategori, setKategori] = useState("");
  const [status, setStatus] = useState<"" | "true" | "false">("");
  const [hapus, setHapus] = useState<Product | null>(null);
  const paging = useCursorPagination();
  const qTunda = useDebounced(q.trim(), 300);
  const { data: kategoriList = [] } = useCategories();

  const params = useMemo(
    () => ({
      limit: LIMIT,
      cursor: paging.cursor,
      q: qTunda || undefined,
      categoryId: kategori || undefined,
      isActive: status === "" ? undefined : status === "true",
    }),
    [paging.cursor, qTunda, kategori, status],
  );
  const { data, isLoading, isFetching, isError } = useProducts(params);

  const namaKategori = (id: string | null) => (id ? (kategoriList.find((c) => c.id === id)?.name ?? "-") : "Tanpa kategori");
  const adaFilter = Boolean(qTunda || kategori || status);

  const hapusMut = useMutation({
    mutationFn: (id: string) => api.products.remove(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: qk.products });
      toast.success("Produk dihapus.");
      setHapus(null);
    },
    onError: (e) => {
      toast.error(pesanError(e));
      setHapus(null);
    },
  });

  const harga = (p: Product) => (
    <div>
      <div>{formatRupiah(p.price)}</div>
      {p.variants.length > 0 && <div className="text-xs text-muted-foreground">{p.variants.length} varian</div>}
    </div>
  );
  const statusBadge = (p: Product) => <Badge variant={p.isActive ? "secondary" : "outline"}>{p.isActive ? "Aktif" : "Nonaktif"}</Badge>;
  const aksi = (p: Product) => (
    <div className="flex gap-1">
      <Button variant="ghost" size="icon-sm" aria-label={canWrite ? `Ubah ${p.name}` : `Lihat ${p.name}`} render={<Link href={`/produk/${p.id}`} />}>
        <PencilIcon />
      </Button>
      {canWrite && (
        <Button variant="ghost" size="icon-sm" aria-label={`Hapus ${p.name}`} onClick={() => setHapus(p)}>
          <Trash2Icon className="text-destructive" />
        </Button>
      )}
    </div>
  );

  const kolom: ColumnDef<Product>[] = [
    {
      id: "nama",
      header: "Produk",
      cell: ({ row }) => (
        <Link href={`/produk/${row.original.id}`} className="flex items-center gap-3 hover:underline">
          <ProductThumb url={row.original.imageUrl} name={row.original.name} />
          <div className="min-w-0">
            <div className="font-medium">{row.original.name}</div>
            {row.original.sku && <div className="text-xs text-muted-foreground">SKU {row.original.sku}</div>}
          </div>
        </Link>
      ),
    },
    { id: "kategori", header: "Kategori", cell: ({ row }) => namaKategori(row.original.categoryId) },
    { id: "harga", header: "Harga", cell: ({ row }) => harga(row.original) },
    { id: "status", header: "Status", cell: ({ row }) => statusBadge(row.original) },
    { id: "aksi", header: "", cell: ({ row }) => aksi(row.original) },
  ];

  const kosong = adaFilter ? (
    <EmptyState
      icon={SearchIcon}
      title="Produk tidak ketemu"
      description="Coba kata kunci lain atau hapus filter."
      action={
        <Button
          variant="outline"
          onClick={() => {
            setQ("");
            setKategori("");
            setStatus("");
            paging.reset();
          }}
        >
          Hapus filter
        </Button>
      }
    />
  ) : (
    <EmptyState
      icon={BoxesIcon}
      title="Belum ada produk"
      description="Tambah produk pertamamu supaya bisa dijual di kasir."
      action={canWrite ? <Button render={<Link href="/produk/baru" />}>Tambah produk</Button> : undefined}
    />
  );

  return (
    <>
      <PageHeader
        title="Produk"
        description="Daftar semua produk yang kamu jual."
        actions={
          canWrite && (
            <Button render={<Link href="/produk/baru" />}>
              <PlusIcon /> Tambah produk
            </Button>
          )
        }
      />

      <div className="mb-4 grid gap-2 sm:grid-cols-[1fr_12rem_10rem]">
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="h-9 pl-8"
            placeholder="Cari nama, SKU, atau barcode"
            aria-label="Cari produk"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              paging.reset();
            }}
          />
        </div>
        <NativeSelect
          aria-label="Filter kategori"
          value={kategori}
          onChange={(e) => {
            setKategori(e.target.value);
            paging.reset();
          }}
        >
          <option value="">Semua kategori</option>
          {kategoriList.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect
          aria-label="Filter status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as typeof status);
            paging.reset();
          }}
        >
          <option value="">Semua status</option>
          <option value="true">Aktif</option>
          <option value="false">Nonaktif</option>
        </NativeSelect>
      </div>

      {isError ? (
        <p className="text-sm text-destructive">Gagal memuat produk. Coba muat ulang.</p>
      ) : (
        <DataTable
          columns={kolom}
          data={data?.data ?? []}
          loading={isLoading}
          getRowId={(p) => p.id}
          empty={kosong}
          paging={{
            page: paging.page,
            hasPrev: paging.hasPrev,
            hasNext: Boolean(data?.nextCursor),
            onPrev: paging.prev,
            onNext: () => data?.nextCursor && paging.next(data.nextCursor),
            fetching: isFetching,
          }}
          mobileCard={(p) => (
            <div className="rounded-xl border bg-card p-4">
              <div className="flex items-start justify-between gap-2">
                <Link href={`/produk/${p.id}`} className="flex min-w-0 items-center gap-3">
                  <ProductThumb url={p.imageUrl} name={p.name} />
                  <div className="min-w-0">
                    <div className="font-medium">{p.name}</div>
                    <div className="text-xs text-muted-foreground">{namaKategori(p.categoryId)}</div>
                  </div>
                </Link>
                {statusBadge(p)}
              </div>
              <div className="mt-2 flex items-end justify-between">
                {harga(p)}
                {aksi(p)}
              </div>
            </div>
          )}
        />
      )}

      <ConfirmDialog
        open={Boolean(hapus)}
        onOpenChange={(o) => !o && setHapus(null)}
        title={`Hapus ${hapus?.name ?? "produk"}?`}
        description="Produk dan semua variannya hilang dari daftar dan tidak bisa dijual lagi di kasir. Riwayat transaksi lama tetap tersimpan. Kalau cuma mau berhenti menjual sementara, nonaktifkan saja produknya."
        loading={hapusMut.isPending}
        onConfirm={() => {
          if (hapus) hapusMut.mutate(hapus.id);
        }}
      />
    </>
  );
}
