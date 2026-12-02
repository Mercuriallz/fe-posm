"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { PencilIcon, PlusIcon, SettingsIcon, StoreIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable } from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { OutletFormDialog, OutletSettingsDialog } from "@/features/outlets/outlet-dialogs";
import { api, type Outlet } from "@/lib/api";
import { pesanError } from "@/lib/errors";
import { qk, useOutlets } from "@/lib/queries";
import { useCanWrite } from "@/lib/use-can-write";

export default function HalamanOutlet() {
  const canWrite = useCanWrite();
  const qc = useQueryClient();
  const { data, isLoading, isError } = useOutlets();
  const [form, setForm] = useState<{ open: boolean; outlet?: Outlet }>({ open: false });
  const [setelan, setSetelan] = useState<Outlet | null>(null);
  const [hapus, setHapus] = useState<Outlet | null>(null);

  const hapusMut = useMutation({
    mutationFn: (id: string) => api.outlets.remove(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: qk.outlets });
      toast.success("Outlet dihapus.");
      setHapus(null);
    },
    onError: (e) => {
      toast.error(pesanError(e));
      setHapus(null);
    },
  });

  const aksi = (o: Outlet) =>
    canWrite ? (
      <div className="flex gap-1">
        <Button variant="outline" size="sm" onClick={() => setSetelan(o)}>
          <SettingsIcon /> Pengaturan
        </Button>
        <Button variant="ghost" size="icon-sm" aria-label={`Ubah ${o.name}`} onClick={() => setForm({ open: true, outlet: o })}>
          <PencilIcon />
        </Button>
        <Button variant="ghost" size="icon-sm" aria-label={`Hapus ${o.name}`} onClick={() => setHapus(o)}>
          <Trash2Icon className="text-destructive" />
        </Button>
      </div>
    ) : null;

  const ringkasPajak = (o: Outlet) => (o.settings?.taxPercent !== undefined ? `Pajak ${o.settings.taxPercent}%` : "Pajak belum diatur");

  const kolom: ColumnDef<Outlet>[] = [
    {
      id: "nama",
      header: "Outlet",
      cell: ({ row }) => (
        <div>
          <div className="font-medium">{row.original.name}</div>
          <div className="text-xs text-muted-foreground">{row.original.address || "Alamat belum diisi"}</div>
        </div>
      ),
    },
    { id: "kode", header: "Kode", cell: ({ row }) => <Badge variant="secondary">{row.original.code}</Badge> },
    { id: "pajak", header: "Pajak", cell: ({ row }) => <span className="text-sm">{ringkasPajak(row.original)}</span> },
    { id: "aksi", header: "", cell: ({ row }) => aksi(row.original) },
  ];

  return (
    <>
      <PageHeader
        title="Outlet"
        description={canWrite ? "Kelola outlet dan pengaturan struk serta pajaknya." : "Outlet yang ditugaskan ke kamu."}
        actions={
          canWrite && (
            <Button onClick={() => setForm({ open: true })}>
              <PlusIcon /> Tambah outlet
            </Button>
          )
        }
      />
      {isError ? (
        <p className="text-sm text-destructive">Gagal memuat outlet. Coba muat ulang.</p>
      ) : (
        <DataTable
          columns={kolom}
          data={data ?? []}
          loading={isLoading}
          getRowId={(o) => o.id}
          empty={
            <EmptyState
              icon={StoreIcon}
              title="Belum ada outlet"
              description="Tambah outlet pertamamu untuk mulai berjualan."
              action={canWrite ? <Button onClick={() => setForm({ open: true })}>Tambah outlet</Button> : undefined}
            />
          }
          mobileCard={(o) => (
            <div className="space-y-3 rounded-xl border bg-card p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-medium">{o.name}</div>
                  <div className="text-xs text-muted-foreground">{o.address || "Alamat belum diisi"}</div>
                </div>
                <Badge variant="secondary">{o.code}</Badge>
              </div>
              <div className="text-sm text-muted-foreground">{ringkasPajak(o)}</div>
              {aksi(o)}
            </div>
          )}
        />
      )}

      <OutletFormDialog open={form.open} onOpenChange={(open) => setForm((f) => ({ ...f, open }))} outlet={form.outlet} />
      <OutletSettingsDialog open={Boolean(setelan)} onOpenChange={(o) => !o && setSetelan(null)} outlet={setelan} />
      <ConfirmDialog
        open={Boolean(hapus)}
        onOpenChange={(o) => !o && setHapus(null)}
        title={`Hapus outlet ${hapus?.name ?? ""}?`}
        description="Outlet hilang dari daftar dan staf yang ditugaskan di sini kehilangan aksesnya. Riwayat transaksi yang sudah ada tetap tersimpan. Aksi ini tidak bisa dibatalkan."
        loading={hapusMut.isPending}
        onConfirm={() => { if (hapus) hapusMut.mutate(hapus.id); }}
      />
    </>
  );
}
