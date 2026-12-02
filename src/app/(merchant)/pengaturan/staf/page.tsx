"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { KeyRoundIcon, MoreVerticalIcon, PencilIcon, PlusIcon, PowerIcon, ShieldIcon, Trash2Icon, UsersIcon } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable } from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { ResetPinDialog, StaffFormDialog, StaffRolesDialog } from "@/features/staff/staff-dialogs";
import { api, type Outlet, type Staff } from "@/lib/api";
import { pesanError } from "@/lib/errors";
import { qk, useOutlets, useStaffList } from "@/lib/queries";
import { selectIsOwner, selectUser, useSessionStore } from "@/stores/session-store";

const NAMA_PERAN = { OWNER: "Pemilik", MANAGER: "Manajer", CASHIER: "Kasir" } as const;
const isPemilik = (s: Staff) => s.outletRoles.some((r) => r.role === "OWNER");

export default function HalamanStaf() {
  const router = useRouter();
  const isOwner = useSessionStore(selectIsOwner);
  const me = useSessionStore(selectUser);
  const qc = useQueryClient();
  const { data, isLoading, isError } = useStaffList(isOwner);
  const { data: outlets = [] } = useOutlets();

  const [form, setForm] = useState<{ open: boolean; staff?: Staff }>({ open: false });
  const [peran, setPeran] = useState<Staff | null>(null);
  const [pin, setPin] = useState<Staff | null>(null);
  const [hapus, setHapus] = useState<Staff | null>(null);
  const [nonaktif, setNonaktif] = useState<Staff | null>(null);

  // Manajer tidak punya akses halaman ini (kosmetik; backend juga menolak).
  useEffect(() => {
    if (me && !isOwner) router.replace("/");
  }, [me, isOwner, router]);

  const invalidate = () => qc.invalidateQueries({ queryKey: qk.staff });

  const toggleAktif = useMutation({
    mutationFn: (s: Staff) => api.staff.update(s.id, { isActive: !s.isActive }),
    onSuccess: (_, s) => {
      void invalidate();
      toast.success(s.isActive ? "Staf dinonaktifkan." : "Staf diaktifkan lagi.");
      setNonaktif(null);
    },
    onError: (e) => {
      toast.error(pesanError(e));
      setNonaktif(null);
    },
  });
  const hapusMut = useMutation({
    mutationFn: (s: Staff) => api.staff.remove(s.id),
    onSuccess: () => {
      void invalidate();
      toast.success("Staf dihapus.");
      setHapus(null);
    },
    onError: (e) => {
      toast.error(pesanError(e));
      setHapus(null);
    },
  });

  const namaOutlet = (id: string) => outlets.find((o: Outlet) => o.id === id)?.name ?? "Outlet dihapus";

  const peranBadges = (s: Staff) =>
    s.outletRoles.length === 0 ? (
      <span className="text-xs text-muted-foreground">Belum ditugaskan</span>
    ) : (
      <div className="flex flex-wrap gap-1">
        {s.outletRoles.map((r) => (
          <Badge key={`${r.outletId}-${r.role}`} variant={r.role === "OWNER" ? "default" : "secondary"}>
            {NAMA_PERAN[r.role]} · {namaOutlet(r.outletId)}
          </Badge>
        ))}
      </div>
    );

  const aksi = (s: Staff) => {
    if (isPemilik(s)) return <span className="text-xs text-muted-foreground">Akun pemilik</span>;
    return (
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`Aksi untuk ${s.name}`} />}>
          <MoreVerticalIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-48">
          <DropdownMenuItem onClick={() => setForm({ open: true, staff: s })}>
            <PencilIcon /> Ubah data
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setPeran(s)}>
            <ShieldIcon /> Atur peran
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setPin(s)}>
            <KeyRoundIcon /> Reset PIN
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => (s.isActive ? setNonaktif(s) : toggleAktif.mutate(s))}>
            <PowerIcon /> {s.isActive ? "Nonaktifkan" : "Aktifkan"}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onClick={() => setHapus(s)}>
            <Trash2Icon /> Hapus
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  };

  const kontak = (s: Staff) => s.email ?? s.phone ?? "-";
  const status = (s: Staff) => <Badge variant={s.isActive ? "secondary" : "outline"}>{s.isActive ? "Aktif" : "Nonaktif"}</Badge>;

  const kolom: ColumnDef<Staff>[] = [
    { id: "nama", header: "Nama", cell: ({ row }) => <span className="font-medium">{row.original.name}</span> },
    { id: "kontak", header: "Kontak", cell: ({ row }) => kontak(row.original) },
    { id: "peran", header: "Peran", cell: ({ row }) => peranBadges(row.original) },
    { id: "status", header: "Status", cell: ({ row }) => status(row.original) },
    { id: "aksi", header: "", cell: ({ row }) => aksi(row.original) },
  ];

  if (!isOwner) return null;

  return (
    <>
      <PageHeader
        title="Staf"
        description="Tambah manajer dan kasir, lalu atur mereka bertugas di outlet mana."
        actions={
          <Button onClick={() => setForm({ open: true })}>
            <PlusIcon /> Tambah staf
          </Button>
        }
      />
      {isError ? (
        <p className="text-sm text-destructive">Gagal memuat staf. Coba muat ulang.</p>
      ) : (
        <DataTable
          columns={kolom}
          data={data ?? []}
          loading={isLoading}
          getRowId={(s) => s.id}
          empty={
            <EmptyState
              icon={UsersIcon}
              title="Belum ada staf"
              description="Tambahkan manajer atau kasir supaya bisa membantu usahamu."
              action={<Button onClick={() => setForm({ open: true })}>Tambah staf</Button>}
            />
          }
          mobileCard={(s) => (
            <div className="space-y-2 rounded-xl border bg-card p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-medium">{s.name}</div>
                  <div className="truncate text-xs text-muted-foreground">{kontak(s)}</div>
                </div>
                <div className="flex items-center gap-1">
                  {status(s)}
                  {aksi(s)}
                </div>
              </div>
              {peranBadges(s)}
            </div>
          )}
        />
      )}

      <StaffFormDialog open={form.open} onOpenChange={(open) => setForm((f) => ({ ...f, open }))} staff={form.staff} />
      <StaffRolesDialog open={Boolean(peran)} onOpenChange={(o) => !o && setPeran(null)} staff={peran} />
      <ResetPinDialog open={Boolean(pin)} onOpenChange={(o) => !o && setPin(null)} staff={pin} />
      <ConfirmDialog
        open={Boolean(nonaktif)}
        onOpenChange={(o) => !o && setNonaktif(null)}
        title={`Nonaktifkan ${nonaktif?.name ?? "staf"}?`}
        description="Staf ini tidak bisa masuk ke dashboard maupun aplikasi kasir sampai kamu mengaktifkannya lagi. Datanya tetap tersimpan."
        confirmLabel="Nonaktifkan"
        loading={toggleAktif.isPending}
        onConfirm={() => {
          if (nonaktif) toggleAktif.mutate(nonaktif);
        }}
      />
      <ConfirmDialog
        open={Boolean(hapus)}
        onOpenChange={(o) => !o && setHapus(null)}
        title={`Hapus ${hapus?.name ?? "staf"}?`}
        description="Akun staf ini dihapus dan tidak bisa masuk lagi. Riwayat transaksi yang pernah ia catat tetap tersimpan. Aksi ini tidak bisa dibatalkan."
        loading={hapusMut.isPending}
        onConfirm={() => {
          if (hapus) hapusMut.mutate(hapus);
        }}
      />
    </>
  );
}
