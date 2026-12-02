"use client";

import { useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Field } from "@/components/shared/field";
import { FormDialog } from "@/components/shared/form-dialog";
import { api, type Outlet } from "@/lib/api";
import { fieldErrors, isErrorCode, pesanError } from "@/lib/errors";
import { qk } from "@/lib/queries";

const skema = z.object({
  name: z.string().trim().min(1, "Isi nama perangkat").max(60, "Maksimal 60 karakter"),
  outletId: z.string().min(1, "Pilih outlet"),
  code: z
    .string()
    .trim()
    .refine((v) => v === "" || /^[A-Za-z0-9]{1,6}$/.test(v), "1-6 huruf atau angka"),
});
type Nilai = z.infer<typeof skema>;

/** Dialog daftarkan perangkat kasir baru -> POST /devices/register. */
export function DeviceRegisterDialog({
  open,
  onOpenChange,
  outlets,
  defaultOutletId,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  outlets: Outlet[];
  defaultOutletId: string | null;
}) {
  const qc = useQueryClient();
  const { register, handleSubmit, reset, setError, formState } = useForm<Nilai>({
    resolver: zodResolver(skema),
    defaultValues: { name: "", outletId: "", code: "" },
  });

  useEffect(() => {
    if (open) reset({ name: "", outletId: defaultOutletId ?? outlets[0]?.id ?? "", code: "" });
  }, [open, defaultOutletId, outlets, reset]);

  const simpan = useMutation({
    mutationFn: (v: Nilai) => api.devices.register({ name: v.name, outletId: v.outletId, code: v.code || undefined }),
    onSuccess: (d) => {
      void qc.invalidateQueries({ queryKey: qk.devices });
      toast.success(`Perangkat ${d.name} didaftarkan dengan kode ${d.code}.`);
      onOpenChange(false);
    },
    onError: (e) => {
      if (isErrorCode(e, "DEVICE_CODE_TAKEN")) return setError("code", { message: pesanError(e) });
      const fe = fieldErrors(e);
      const adaField = Object.entries(fe).filter(([k]) => k in skema.shape);
      adaField.forEach(([k, m]) => setError(k as keyof Nilai, { message: m }));
      if (!adaField.length) toast.error(pesanError(e));
    },
  });

  return (
    <FormDialog open={open} onOpenChange={onOpenChange} title="Daftarkan perangkat" description="Perangkat kasir baru yang akan dipakai di salah satu outlet.">
      <form onSubmit={handleSubmit((v) => simpan.mutate(v))} className="space-y-4" noValidate>
        <Field label="Nama perangkat" htmlFor="d-name" error={formState.errors.name?.message} hint="Contoh: Kasir 1">
          <Input id="d-name" className="h-9" {...register("name")} />
        </Field>
        <Field label="Outlet" htmlFor="d-outlet" error={formState.errors.outletId?.message}>
          <NativeSelect id="d-outlet" {...register("outletId")}>
            {outlets.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field
          label="Kode perangkat"
          htmlFor="d-code"
          error={formState.errors.code?.message}
          hint="Opsional. 1-6 huruf/angka, dipakai di nomor struk. Kosongkan untuk dibuat otomatis (D1, D2, ...)."
        >
          <Input id="d-code" className="h-9 uppercase" maxLength={6} {...register("code")} />
        </Field>
        <Button type="submit" className="w-full" size="lg" disabled={simpan.isPending}>
          {simpan.isPending ? "Mendaftarkan..." : "Daftarkan"}
        </Button>
      </form>
    </FormDialog>
  );
}
