"use client";

import { useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/shared/field";
import { FormDialog } from "@/components/shared/form-dialog";
import { api, type OrderDetail } from "@/lib/api";
import { pesanError } from "@/lib/errors";
import { buatPemegangKunci } from "@/lib/idempotency";

/** Kirim struk digital: email atau nomor HP (WhatsApp); jenisnya ditentukan backend dari isinya. */
export function SendReceiptDialog({ open, onOpenChange, order }: { open: boolean; onOpenChange: (o: boolean) => void; order: OrderDetail }) {
  const [target, setTarget] = useState("");
  const [galat, setGalat] = useState<string>();
  const kunci = useRef(buatPemegangKunci()).current;

  const kirim = useMutation({
    mutationFn: () => api.receipts.send(order.id, { target: target.trim() }, kunci.ambil()),
    onSuccess: (r) => {
      kunci.setelah();
      toast.success(`Struk dikirim ke ${r.channel === "EMAIL" ? "email" : "WhatsApp"} ${r.target}.`);
      setTarget("");
      onOpenChange(false);
    },
    onError: (e) => {
      kunci.setelah(e);
      toast.error(pesanError(e));
    },
  });

  function submit(ev: React.FormEvent) {
    ev.preventDefault();
    if (!target.trim()) return setGalat("Isi email atau nomor HP");
    setGalat(undefined);
    kirim.mutate();
  }

  return (
    <FormDialog open={open} onOpenChange={onOpenChange} title="Kirim struk" description={`Struk ${order.receiptNo} dikirim sebagai tautan.`}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Email atau nomor HP (WhatsApp)" htmlFor="sr-target" error={galat}>
          <Input
            id="sr-target"
            autoComplete="off"
            className="h-9"
            value={target}
            onChange={(e) => {
              setTarget(e.target.value);
              kunci.reset();
            }}
          />
        </Field>
        <Button type="submit" className="w-full" size="lg" disabled={kirim.isPending}>
          {kirim.isPending ? "Mengirim..." : "Kirim struk"}
        </Button>
      </form>
    </FormDialog>
  );
}
