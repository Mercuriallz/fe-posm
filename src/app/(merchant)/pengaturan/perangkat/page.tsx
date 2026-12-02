"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { PlusIcon, SmartphoneIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable } from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { DeviceRegisterDialog } from "@/features/devices/device-dialog";
import { api, type Device } from "@/lib/api";
import { pesanError } from "@/lib/errors";
import { qk, useDevices, useOutlets } from "@/lib/queries";
import { useOutletAktif } from "@/lib/use-outlet-aktif";
import { formatWaktu } from "@/lib/waktu";

export default function HalamanPerangkat() {
  const qc = useQueryClient();
  const { outletId } = useOutletAktif();
  const { data: outlets = [] } = useOutlets();
  const { data, isLoading, isError, error } = useDevices();
  const [daftar, setDaftar] = useState(false);
  const [hapus, setHapus] = useState<Device | null>(null);

  const outletDari = (id: string) => outlets.find((o) => o.id === id);
  const namaOutlet = (id: string) => outletDari(id)?.name ?? "Outlet dihapus";
  const terakhir = (d: Device) => (d.lastSeenAt ? formatWaktu(d.lastSeenAt, outletDari(d.outletId)?.timezone) : "Belum pernah");

  const hapusMut = useMutation({
    mutationFn: (id: string) => api.devices.remove(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: qk.devices });
      toast.success("Perangkat dihapus dan sesinya dicabut.");
      setHapus(null);
    },
    onError: (e) => {
      toast.error(pesanError(e));
      setHapus(null);
    },
  });

  const aksi = (d: Device) => (
    <Button variant="ghost" size="icon-sm" aria-label={`Hapus ${d.name}`} onClick={() => setHapus(d)}>
      <Trash2Icon className="text-destructive" />
    </Button>
  );

  const kolom: ColumnDef<Device>[] = [
    { id: "nama", header: "Nama", cell: ({ row }) => <span className="font-medium">{row.original.name}</span> },
    { id: "kode", header: "Kode", cell: ({ row }) => <code className="rounded bg-muted px-1.5 py-0.5 text-xs">{row.original.code}</code> },
    { id: "outlet", header: "Outlet", cell: ({ row }) => namaOutlet(row.original.outletId) },
    { id: "terlihat", header: "Terakhir terlihat", cell: ({ row }) => terakhir(row.original) },
    { id: "aksi", header: "", cell: ({ row }) => aksi(row.original) },
  ];

  return (
    <>
      <PageHeader
        title="Perangkat"
        description="Perangkat kasir yang terdaftar. Kodenya dipakai di nomor struk."
        actions={
          <Button onClick={() => setDaftar(true)}>
            <PlusIcon /> Daftarkan perangkat
          </Button>
        }
      />
      {isError ? (
        <p className="text-sm text-destructive">{pesanError(error)}</p>
      ) : (
        <DataTable
          columns={kolom}
          data={data ?? []}
          loading={isLoading}
          getRowId={(d) => d.id}
          empty={
            <EmptyState
              icon={SmartphoneIcon}
              title="Belum ada perangkat"
              description="Daftarkan perangkat kasir dulu supaya kasir bisa masuk dengan PIN dan menyinkronkan transaksi."
              action={<Button onClick={() => setDaftar(true)}>Daftarkan perangkat</Button>}
            />
          }
          mobileCard={(d) => (
            <div className="flex items-start justify-between gap-2 rounded-xl border bg-card p-4">
              <div className="min-w-0">
                <div className="font-medium">
                  {d.name} <code className="ml-1 rounded bg-muted px-1.5 py-0.5 text-xs">{d.code}</code>
                </div>
                <div className="text-xs text-muted-foreground">{namaOutlet(d.outletId)}</div>
                <div className="text-xs text-muted-foreground">Terakhir terlihat: {terakhir(d)}</div>
              </div>
              {aksi(d)}
            </div>
          )}
        />
      )}

      <DeviceRegisterDialog open={daftar} onOpenChange={setDaftar} outlets={outlets} defaultOutletId={outletId} />
      <ConfirmDialog
        open={Boolean(hapus)}
        onOpenChange={(o) => !o && setHapus(null)}
        title={`Hapus ${hapus?.name ?? "perangkat"}?`}
        description="Semua sesi perangkat ini dicabut: kasir yang sedang masuk di perangkat itu langsung keluar dan tidak bisa masuk lagi sampai perangkat didaftarkan ulang. Riwayat transaksi dari perangkat ini tetap tersimpan. Aksi ini tidak bisa dibatalkan."
        confirmLabel="Hapus perangkat"
        loading={hapusMut.isPending}
        onConfirm={() => {
          if (hapus) hapusMut.mutate(hapus.id);
        }}
      />
    </>
  );
}
