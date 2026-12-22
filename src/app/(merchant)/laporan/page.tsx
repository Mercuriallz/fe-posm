"use client";

import { useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { BarChart3Icon, DownloadIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/skeleton";
import { DataTable } from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { BarChart } from "@/features/laporan/bar-chart";
import { api, type SalesGroupBy, type SalesRow } from "@/lib/api";
import { pesanError } from "@/lib/errors";
import { formatRupiah } from "@/lib/format";
import { LABEL_PRESET, OPSI_GRUP, labelTanggalPendek, rentangPreset, type PresetRentang } from "@/lib/laporan";
import { useOutlets, useRefundReport, useSalesReport } from "@/lib/queries";
import { useOutletAktif } from "@/lib/use-outlet-aktif";
import { formatWaktu, tanggalHariIni } from "@/lib/waktu";

const MAKS_HARI = 366;

export default function HalamanLaporan() {
  const outlets = useOutlets();
  const { tz } = useOutletAktif();
  const hariIni = tanggalHariIni(tz);
  const [preset, setPreset] = useState<PresetRentang | "kustom">("7-hari");
  const [kustom, setKustom] = useState({ from: "", to: "" });
  const [outletId, setOutletId] = useState("");
  const [groupBy, setGroupBy] = useState<SalesGroupBy>("day");
  const [mengunduh, setMengunduh] = useState(false);

  const rentang = preset === "kustom" ? kustom : rentangPreset(preset, hariIni);
  const rentangValid = Boolean(
    rentang.from && rentang.to && rentang.from <= rentang.to &&
      (Date.parse(rentang.to) - Date.parse(rentang.from)) / 86_400_000 + 1 <= MAKS_HARI,
  );
  const params = useMemo(
    () => ({ from: rentang.from, to: rentang.to, groupBy, outletId: outletId || undefined }),
    [rentang.from, rentang.to, groupBy, outletId],
  );
  const laporan = useSalesReport(params, rentangValid);
  const refund = useRefundReport({ from: rentang.from, to: rentang.to, outletId: outletId || undefined }, rentangValid);
  const grup = OPSI_GRUP.find((g) => g.value === groupBy)!;
  const t = laporan.data?.totals;

  const unduh = async () => {
    setMengunduh(true);
    try {
      const blob = await api.reports.exportSales(params);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `penjualan-${groupBy}-${params.from}_${params.to}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      toast.error(pesanError(e));
    } finally {
      setMengunduh(false);
    }
  };

  const adaRefund = groupBy === "day" || groupBy === "hour";
  const kolom: ColumnDef<SalesRow>[] = [
    { id: "label", header: grup.kolom, cell: ({ row }) => <span className="font-medium">{row.original.label}</span> },
    { id: "orders", header: "Transaksi", cell: ({ row }) => row.original.orders },
    ...(groupBy === "product" || groupBy === "category"
      ? [{ id: "qty", header: "Jumlah barang", cell: ({ row }) => row.original.quantity } as ColumnDef<SalesRow>]
      : []),
    { id: "amount", header: "Penjualan", cell: ({ row }) => formatRupiah(row.original.amount) },
    ...(adaRefund
      ? [
          { id: "refunds", header: "Refund", cell: ({ row }) => (row.original.refunds ? `-${formatRupiah(row.original.refunds)}` : "-") } as ColumnDef<SalesRow>,
          { id: "net", header: "Bersih", cell: ({ row }) => <span className="font-medium">{formatRupiah(row.original.net)}</span> } as ColumnDef<SalesRow>,
        ]
      : []),
  ];

  const rows = laporan.data?.rows ?? [];
  const grafik = groupBy === "day" || groupBy === "hour";
  const kosong = <EmptyState icon={BarChart3Icon} title="Belum ada penjualan" description="Tidak ada transaksi pada rentang ini." />;

  return (
    <>
      <PageHeader
        title="Laporan penjualan"
        description="Penjualan bruto = transaksi selesai + yang kemudian di-refund; refund dikurangkan pada tanggal refund. Tanggal dan jam mengikuti zona waktu tiap outlet."
        actions={
          <Button variant="outline" onClick={unduh} disabled={!rentangValid || mengunduh || !rows.length}>
            <DownloadIcon className="size-4" /> {mengunduh ? "Mengunduh..." : "Unduh CSV"}
          </Button>
        }
      />

      <div className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <NativeSelect aria-label="Rentang tanggal" value={preset} onChange={(e) => setPreset(e.target.value as PresetRentang | "kustom")}>
          {(Object.keys(LABEL_PRESET) as PresetRentang[]).map((k) => (
            <option key={k} value={k}>{LABEL_PRESET[k]}</option>
          ))}
          <option value="kustom">Pilih tanggal...</option>
        </NativeSelect>
        <NativeSelect aria-label="Outlet" value={outletId} onChange={(e) => setOutletId(e.target.value)}>
          <option value="">Semua outlet</option>
          {outlets.data?.map((o) => (
            <option key={o.id} value={o.id}>{o.name}</option>
          ))}
        </NativeSelect>
        <NativeSelect aria-label="Kelompokkan" value={groupBy} onChange={(e) => setGroupBy(e.target.value as SalesGroupBy)}>
          {OPSI_GRUP.map((g) => (
            <option key={g.value} value={g.value}>{g.label}</option>
          ))}
        </NativeSelect>
      </div>
      {preset === "kustom" && (
        <div className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <Input type="date" aria-label="Dari tanggal" value={kustom.from} max={kustom.to || hariIni} onChange={(e) => setKustom((k) => ({ ...k, from: e.target.value }))} />
          <Input type="date" aria-label="Sampai tanggal" value={kustom.to} min={kustom.from} max={hariIni} onChange={(e) => setKustom((k) => ({ ...k, to: e.target.value }))} />
          {!rentangValid && <p className="self-center text-sm text-muted-foreground">Pilih rentang maksimal {MAKS_HARI} hari.</p>}
        </div>
      )}

      {laporan.isError && <p role="alert" className="mb-4 text-sm text-destructive">{pesanError(laporan.error)}</p>}

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Ringkasan label="Penjualan bersih" nilai={t && formatRupiah(t.net)} muat={laporan.isLoading} catatan={t && `Bruto ${formatRupiah(t.gross)}`} />
        <Ringkasan label="Transaksi" nilai={t?.orderCount} muat={laporan.isLoading} catatan={t && `Rata-rata ${formatRupiah(t.averageOrder)}`} />
        <Ringkasan label="Refund" nilai={t && formatRupiah(t.refundTotal)} muat={laporan.isLoading} catatan={t && `${t.refundCount} transaksi`} />
        <Ringkasan label="Diskon · Pajak · Service" nilai={t && formatRupiah(t.discount)} muat={laporan.isLoading} catatan={t && `Pajak ${formatRupiah(t.tax)} · Service ${formatRupiah(t.service)}`} />
      </div>

      {grafik && rows.length > 0 && (
        <div className="mb-4 rounded-xl border bg-card p-4">
          <h2 className="mb-3 text-sm font-medium">Penjualan bersih {groupBy === "day" ? "per hari" : "per jam"}</h2>
          <BarChart
            data={rows.map((r) => ({ key: r.key, label: groupBy === "day" ? labelTanggalPendek(r.key) : r.key, net: r.net, orders: r.orders }))}
            labelSetiap={Math.max(1, Math.ceil(rows.length / 12))}
          />
        </div>
      )}

      <DataTable columns={kolom} data={rows} loading={laporan.isLoading && rentangValid} getRowId={(r) => r.key} empty={kosong} />

      {refund.data && refund.data.count > 0 && (
        <section className="mt-8">
          <h2 className="mb-1 text-base font-semibold">Refund pada rentang ini</h2>
          <p className="mb-3 text-sm text-muted-foreground">
            {refund.data.count} transaksi, total {formatRupiah(refund.data.total)}.
          </p>
          <DataTable
            columns={[
              { id: "struk", header: "No. struk", cell: ({ row }) => <span className="font-medium">{row.original.receiptNo}</span> },
              { id: "waktu", header: "Waktu", cell: ({ row }) => formatWaktu(row.original.occurredAt, tz) },
              { id: "outlet", header: "Outlet", cell: ({ row }) => row.original.outletName },
              { id: "jumlah", header: "Jumlah", cell: ({ row }) => formatRupiah(row.original.amount) },
              { id: "alasan", header: "Alasan", cell: ({ row }) => row.original.reason },
              { id: "oleh", header: "Diminta / disetujui", cell: ({ row }) => `${row.original.requestedBy} / ${row.original.approvedBy}` },
            ]}
            data={refund.data.rows}
            getRowId={(r) => r.id}
          />
        </section>
      )}
    </>
  );
}

function Ringkasan({ label, nilai, catatan, muat }: { label: string; nilai: React.ReactNode; catatan?: React.ReactNode; muat?: boolean }) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="text-sm text-muted-foreground">{label}</div>
      {muat ? <Skeleton className="mt-1 h-7 w-24" /> : <div className="text-2xl font-semibold">{nilai ?? "-"}</div>}
      {catatan && <div className="mt-0.5 text-xs text-muted-foreground">{catatan}</div>}
    </div>
  );
}
