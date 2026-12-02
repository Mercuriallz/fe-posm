"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { LayersIcon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { ModifierGroupDialog } from "@/features/catalog/modifier-group-dialog";
import { api, type ModifierGroup } from "@/lib/api";
import { pesanError } from "@/lib/errors";
import { formatRupiah } from "@/lib/format";
import { qk, useModifierGroups } from "@/lib/queries";
import { useCanWrite } from "@/lib/use-can-write";

function aturan(g: ModifierGroup) {
  const pilih = g.minSelect === g.maxSelect ? `Pilih ${g.maxSelect}` : `Pilih ${g.minSelect}-${g.maxSelect}`;
  return `${g.required ? "Wajib" : "Opsional"} · ${pilih}`;
}

export default function HalamanModifier() {
  const canWrite = useCanWrite();
  const qc = useQueryClient();
  const { data, isLoading, isError } = useModifierGroups();
  const [form, setForm] = useState<{ open: boolean; group?: ModifierGroup }>({ open: false });
  const [hapus, setHapus] = useState<ModifierGroup | null>(null);

  const hapusMut = useMutation({
    mutationFn: (id: string) => api.modifierGroups.remove(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: qk.modifierGroups });
      void qc.invalidateQueries({ queryKey: qk.products });
      toast.success("Grup modifier dihapus.");
      setHapus(null);
    },
    onError: (e) => {
      toast.error(pesanError(e));
      setHapus(null);
    },
  });

  return (
    <>
      <PageHeader
        title="Modifier"
        description="Pilihan tambahan untuk produk, seperti level gula, topping, atau ukuran."
        actions={
          canWrite && (
            <Button onClick={() => setForm({ open: true })}>
              <PlusIcon /> Tambah grup
            </Button>
          )
        }
      />
      {isError ? (
        <p className="text-sm text-destructive">Gagal memuat modifier. Coba muat ulang.</p>
      ) : isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-28 w-full rounded-xl" />
          <Skeleton className="h-28 w-full rounded-xl" />
        </div>
      ) : data && data.length > 0 ? (
        <div className="grid gap-3 md:grid-cols-2">
          {data.map((g) => (
            <div key={g.id} className="space-y-3 rounded-xl border bg-card p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-medium">{g.name}</div>
                  <div className="text-xs text-muted-foreground">{aturan(g)}</div>
                </div>
                {canWrite && (
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon-sm" aria-label={`Ubah ${g.name}`} onClick={() => setForm({ open: true, group: g })}>
                      <PencilIcon />
                    </Button>
                    <Button variant="ghost" size="icon-sm" aria-label={`Hapus ${g.name}`} onClick={() => setHapus(g)}>
                      <Trash2Icon className="text-destructive" />
                    </Button>
                  </div>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {g.options.map((o) => (
                  <Badge key={o.id} variant="secondary">
                    {o.name}
                    {o.priceDelta !== 0 && ` (${o.priceDelta > 0 ? "+" : ""}${formatRupiah(o.priceDelta)})`}
                  </Badge>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={LayersIcon}
          title="Belum ada grup modifier"
          description="Buat grup seperti Level gula atau Topping, lalu pasang ke produk."
          action={canWrite ? <Button onClick={() => setForm({ open: true })}>Tambah grup modifier</Button> : undefined}
        />
      )}
      <ModifierGroupDialog open={form.open} onOpenChange={(open) => setForm((f) => ({ ...f, open }))} group={form.group} />
      <ConfirmDialog
        open={Boolean(hapus)}
        onOpenChange={(o) => !o && setHapus(null)}
        title={`Hapus grup ${hapus?.name ?? ""}?`}
        description="Grup dan semua opsinya dihapus, dan otomatis dilepas dari produk yang memakainya. Aksi ini tidak bisa dibatalkan."
        loading={hapusMut.isPending}
        onConfirm={() => {
          if (hapus) hapusMut.mutate(hapus.id);
        }}
      />
    </>
  );
}
