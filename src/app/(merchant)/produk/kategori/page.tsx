"use client";

import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { PencilIcon, PlusIcon, TagsIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable } from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/empty-state";
import { Field } from "@/components/shared/field";
import { FormDialog } from "@/components/shared/form-dialog";
import { PageHeader } from "@/components/shared/page-header";
import { api, type Category } from "@/lib/api";
import { fieldErrors, pesanError } from "@/lib/errors";
import { qk, useCategories } from "@/lib/queries";
import { useCanWrite } from "@/lib/use-can-write";

const skema = z.object({
  name: z.string().trim().min(1, "Isi nama kategori").max(100, "Maksimal 100 karakter"),
  sortOrder: z.string().refine((v) => v === "" || /^\d{1,6}$/.test(v), "Angka 0 atau lebih"),
});
type Nilai = z.infer<typeof skema>;

function KategoriDialog({ open, onOpenChange, kategori }: { open: boolean; onOpenChange: (o: boolean) => void; kategori?: Category }) {
  const qc = useQueryClient();
  const form = useForm<Nilai>({ resolver: zodResolver(skema), defaultValues: { name: "", sortOrder: "" } });
  const { register, handleSubmit, reset, setError, formState } = form;
  useEffect(() => {
    if (open) reset({ name: kategori?.name ?? "", sortOrder: kategori ? String(kategori.sortOrder) : "" });
  }, [open, kategori, reset]);

  const simpan = useMutation({
    mutationFn: (v: Nilai) => {
      const body = { name: v.name, sortOrder: v.sortOrder === "" ? undefined : Number(v.sortOrder) };
      return kategori ? api.categories.update(kategori.id, body) : api.categories.create(body);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: qk.categories });
      toast.success(kategori ? "Kategori diperbarui." : "Kategori ditambahkan.");
      onOpenChange(false);
    },
    onError: (e) => {
      const fe = fieldErrors(e);
      if (fe.name) setError("name", { message: fe.name });
      else if (fe.sortOrder) setError("sortOrder", { message: fe.sortOrder });
      else toast.error(pesanError(e));
    },
  });

  return (
    <FormDialog open={open} onOpenChange={onOpenChange} title={kategori ? "Ubah kategori" : "Tambah kategori"}>
      <form onSubmit={handleSubmit((v) => simpan.mutate(v))} className="space-y-4" noValidate>
        <Field label="Nama kategori" htmlFor="k-name" error={formState.errors.name?.message}>
          <Input id="k-name" className="h-9" autoFocus {...register("name")} />
        </Field>
        <Field label="Urutan tampil" htmlFor="k-order" error={formState.errors.sortOrder?.message} hint="Angka kecil tampil lebih dulu. Boleh dikosongkan.">
          <Input id="k-order" inputMode="numeric" className="h-9" {...register("sortOrder")} />
        </Field>
        <Button type="submit" className="w-full" size="lg" disabled={simpan.isPending}>
          {simpan.isPending ? "Menyimpan..." : "Simpan"}
        </Button>
      </form>
    </FormDialog>
  );
}

export default function HalamanKategori() {
  const canWrite = useCanWrite();
  const qc = useQueryClient();
  const { data, isLoading, isError } = useCategories();
  const [form, setForm] = useState<{ open: boolean; kategori?: Category }>({ open: false });
  const [hapus, setHapus] = useState<Category | null>(null);

  const hapusMut = useMutation({
    mutationFn: (id: string) => api.categories.remove(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: qk.categories });
      void qc.invalidateQueries({ queryKey: qk.products });
      toast.success("Kategori dihapus.");
      setHapus(null);
    },
    onError: (e) => {
      toast.error(pesanError(e));
      setHapus(null);
    },
  });

  const aksi = (c: Category) =>
    canWrite ? (
      <div className="flex gap-1">
        <Button variant="ghost" size="icon-sm" aria-label={`Ubah ${c.name}`} onClick={() => setForm({ open: true, kategori: c })}>
          <PencilIcon />
        </Button>
        <Button variant="ghost" size="icon-sm" aria-label={`Hapus ${c.name}`} onClick={() => setHapus(c)}>
          <Trash2Icon className="text-destructive" />
        </Button>
      </div>
    ) : null;

  const kolom: ColumnDef<Category>[] = [
    { id: "nama", header: "Kategori", cell: ({ row }) => <span className="font-medium">{row.original.name}</span> },
    { id: "urutan", header: "Urutan", cell: ({ row }) => row.original.sortOrder },
    { id: "aksi", header: "", cell: ({ row }) => aksi(row.original) },
  ];

  return (
    <>
      <PageHeader
        title="Kategori"
        description="Kelompokkan produk supaya gampang dicari di kasir."
        actions={
          canWrite && (
            <Button onClick={() => setForm({ open: true })}>
              <PlusIcon /> Tambah kategori
            </Button>
          )
        }
      />
      {isError ? (
        <p className="text-sm text-destructive">Gagal memuat kategori. Coba muat ulang.</p>
      ) : (
        <DataTable
          columns={kolom}
          data={data ?? []}
          loading={isLoading}
          getRowId={(c) => c.id}
          empty={
            <EmptyState
              icon={TagsIcon}
              title="Belum ada kategori"
              description="Buat kategori seperti Kopi, Makanan, atau Snack."
              action={canWrite ? <Button onClick={() => setForm({ open: true })}>Tambah kategori</Button> : undefined}
            />
          }
          mobileCard={(c) => (
            <div className="flex items-center justify-between gap-2 rounded-xl border bg-card p-4">
              <div>
                <div className="font-medium">{c.name}</div>
                <div className="text-xs text-muted-foreground">Urutan {c.sortOrder}</div>
              </div>
              {aksi(c)}
            </div>
          )}
        />
      )}
      <KategoriDialog open={form.open} onOpenChange={(open) => setForm((f) => ({ ...f, open }))} kategori={form.kategori} />
      <ConfirmDialog
        open={Boolean(hapus)}
        onOpenChange={(o) => !o && setHapus(null)}
        title={`Hapus kategori ${hapus?.name ?? ""}?`}
        description="Produk di kategori ini tidak ikut terhapus, tapi jadi tanpa kategori. Aksi ini tidak bisa dibatalkan."
        loading={hapusMut.isPending}
        onConfirm={() => {
          if (hapus) hapusMut.mutate(hapus.id);
        }}
      />
    </>
  );
}
