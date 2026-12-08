"use client";

import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "@/components/shared/field";
import { FormDialog } from "@/components/shared/form-dialog";
import { api, type OrderDetail, type Staff } from "@/lib/api";
import { isErrorCode, pesanError } from "@/lib/errors";
import { formatRupiah } from "@/lib/format";
import { buatPemegangKunci } from "@/lib/idempotency";
import { useStaffList } from "@/lib/queries";

/** Manajer aktif di outlet order: hanya mereka yang bisa menyetujui (pemilik tidak punya PIN). */
export function daftarPenyetuju(staff: Staff[], outletId: string): Staff[] {
  return staff.filter((s) => s.isActive && s.outletRoles.some((r) => r.outletId === outletId && r.role === "MANAGER"));
}

/**
 * Refund penuh satu transaksi. Backend memeriksa PIN penyetuju; Idempotency-Key dipegang selama
 * hasilnya belum pasti, jadi klik ulang setelah jaringan putus tidak membuat refund ganda.
 */
export function RefundDialog({ open, onOpenChange, order }: { open: boolean; onOpenChange: (o: boolean) => void; order: OrderDetail }) {
  const qc = useQueryClient();
  const staff = useStaffList(open);
  const penyetuju = daftarPenyetuju(staff.data ?? [], order.outletId);
  const [approverId, setApproverId] = useState("");
  const [pin, setPin] = useState("");
  const [alasan, setAlasan] = useState("");
  const [galat, setGalat] = useState<{ approver?: string; pin?: string; alasan?: string }>({});
  const kunci = useRef(buatPemegangKunci()).current;

  const kirim = useMutation({
    mutationFn: () => api.orders.refund(order.id, { approverId, pin, reason: alasan.trim() }, kunci.ambil()),
    onSuccess: () => {
      kunci.setelah();
      void qc.invalidateQueries({ queryKey: ["orders"] });
      void qc.invalidateQueries({ queryKey: ["shifts"] });
      toast.success("Transaksi di-refund.");
      setPin("");
      onOpenChange(false);
    },
    onError: (e) => {
      kunci.setelah(e);
      if (isErrorCode(e, "APPROVAL_INVALID")) {
        setPin("");
        return setGalat({ pin: pesanError(e) });
      }
      if (isErrorCode(e, "ORDER_NOT_REFUNDABLE")) void qc.invalidateQueries({ queryKey: ["orders"] });
      toast.error(pesanError(e));
    },
  });

  function submit(ev: React.FormEvent) {
    ev.preventDefault();
    const g: typeof galat = {};
    if (!approverId) g.approver = "Pilih manajer penyetuju";
    if (!/^\d{4,6}$/.test(pin)) g.pin = "PIN 4-6 digit angka";
    if (alasan.trim().length < 3) g.alasan = "Isi alasan refund (minimal 3 karakter)";
    setGalat(g);
    if (Object.keys(g).length === 0) kirim.mutate();
  }

  return (
    <FormDialog
      open={open}
      onOpenChange={(o) => {
        if (!kirim.isPending) onOpenChange(o);
      }}
      title="Refund transaksi"
      description={`${order.receiptNo} · ${formatRupiah(order.total)} akan dikembalikan penuh. Stok dikembalikan dan tidak bisa dibatalkan.`}
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Disetujui oleh" htmlFor="rf-approver" error={galat.approver} hint={staff.isError ? "Daftar manajer tidak bisa dimuat." : undefined}>
          <NativeSelect
            id="rf-approver"
            value={approverId}
            onChange={(e) => {
              setApproverId(e.target.value);
              kunci.reset();
            }}
          >
            <option value="">{staff.isLoading ? "Memuat..." : penyetuju.length ? "Pilih manajer" : "Tidak ada manajer di outlet ini"}</option>
            {penyetuju.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field label="PIN penyetuju" htmlFor="rf-pin" error={galat.pin}>
          <Input
            id="rf-pin"
            type="password"
            inputMode="numeric"
            maxLength={6}
            autoComplete="off"
            className="h-9"
            value={pin}
            onChange={(e) => {
              setPin(e.target.value);
              kunci.reset();
            }}
          />
        </Field>
        <Field label="Alasan" htmlFor="rf-alasan" error={galat.alasan}>
          <Textarea
            id="rf-alasan"
            rows={3}
            maxLength={200}
            value={alasan}
            onChange={(e) => {
              setAlasan(e.target.value);
              kunci.reset();
            }}
          />
        </Field>
        <Button type="submit" variant="destructive" className="w-full" size="lg" disabled={kirim.isPending}>
          {kirim.isPending ? "Memproses..." : "Refund transaksi"}
        </Button>
      </form>
    </FormDialog>
  );
}
