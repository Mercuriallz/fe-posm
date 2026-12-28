"use client";

import { useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "@/components/shared/field";
import { FormDialog } from "@/components/shared/form-dialog";
import { api, type Outlet } from "@/lib/api";
import { fieldErrors, isErrorCode, pesanError } from "@/lib/errors";
import { qk } from "@/lib/queries";
import { OutletLogoField } from "./outlet-logo-field";

const skemaOutlet = z.object({
  name: z.string().trim().min(1, "Isi nama outlet").max(100),
  code: z
    .string()
    .trim()
    .toUpperCase()
    .refine((v) => v === "" || /^[A-Z0-9]{2,6}$/.test(v), "2-6 huruf atau angka"),
  address: z.string().max(255),
  phone: z.string().max(30),
  timezone: z.enum(["Asia/Jakarta", "Asia/Makassar", "Asia/Jayapura"]),
});
type NilaiOutlet = z.infer<typeof skemaOutlet>;

/** Dialog tambah / ubah outlet. Kode outlet hanya bisa diisi saat tambah (backend tidak mengizinkan ubah). */
export function OutletFormDialog({ open, onOpenChange, outlet }: { open: boolean; onOpenChange: (o: boolean) => void; outlet?: Outlet }) {
  const qc = useQueryClient();
  const form = useForm<NilaiOutlet>({
    resolver: zodResolver(skemaOutlet),
    defaultValues: { name: "", code: "", address: "", phone: "", timezone: "Asia/Jakarta" },
  });
  const { register, handleSubmit, reset, setError, formState } = form;

  useEffect(() => {
    if (open)
      reset({
        name: outlet?.name ?? "",
        code: outlet?.code ?? "",
        address: outlet?.address ?? "",
        phone: outlet?.phone ?? "",
        timezone: outlet?.timezone ?? "Asia/Jakarta",
      });
  }, [open, outlet, reset]);

  const simpan = useMutation({
    mutationFn: (v: NilaiOutlet) =>
      outlet
        ? api.outlets.update(outlet.id, { name: v.name, address: v.address, phone: v.phone, timezone: v.timezone })
        : api.outlets.create({
            name: v.name,
            code: v.code || undefined,
            address: v.address || undefined,
            phone: v.phone || undefined,
            timezone: v.timezone,
          }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: qk.outlets });
      toast.success(outlet ? "Outlet diperbarui." : "Outlet ditambahkan.");
      onOpenChange(false);
    },
    onError: (e) => {
      if (isErrorCode(e, "OUTLET_CODE_TAKEN")) return setError("code", { message: pesanError(e) });
      const fe = fieldErrors(e);
      const adaField = Object.entries(fe).filter(([k]) => k in skemaOutlet.shape);
      adaField.forEach(([k, m]) => setError(k as keyof NilaiOutlet, { message: m }));
      if (!adaField.length) toast.error(pesanError(e));
    },
  });

  return (
    <FormDialog open={open} onOpenChange={onOpenChange} title={outlet ? "Ubah outlet" : "Tambah outlet"}>
      <form onSubmit={handleSubmit((v) => simpan.mutate(v))} className="space-y-4" noValidate>
        <Field label="Nama outlet" htmlFor="o-name" error={formState.errors.name?.message}>
          <Input id="o-name" className="h-9" {...register("name")} />
        </Field>
        <Field
          label="Kode outlet"
          htmlFor="o-code"
          error={formState.errors.code?.message}
          hint={outlet ? "Kode tidak bisa diubah." : "Opsional. 2-6 huruf/angka, dipakai di nomor struk. Kosongkan untuk dibuat otomatis."}
        >
          <Input id="o-code" className="h-9 uppercase" disabled={Boolean(outlet)} maxLength={6} {...register("code")} />
        </Field>
        <Field label="Alamat" htmlFor="o-address" error={formState.errors.address?.message}>
          <Textarea id="o-address" rows={2} {...register("address")} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="No. telepon" htmlFor="o-phone" error={formState.errors.phone?.message}>
            <Input id="o-phone" inputMode="tel" className="h-9" {...register("phone")} />
          </Field>
          <Field label="Zona waktu" htmlFor="o-tz">
            <NativeSelect id="o-tz" {...register("timezone")}>
              <option value="Asia/Jakarta">WIB (Jakarta)</option>
              <option value="Asia/Makassar">WITA (Makassar)</option>
              <option value="Asia/Jayapura">WIT (Jayapura)</option>
            </NativeSelect>
          </Field>
        </div>
        <Button type="submit" className="w-full" size="lg" disabled={simpan.isPending}>
          {simpan.isPending ? "Menyimpan..." : "Simpan"}
        </Button>
      </form>
    </FormDialog>
  );
}

const persen = z
  .string()
  .trim()
  .refine((v) => v === "" || (/^\d{1,3}([.,]\d{1,2})?$/.test(v) && Number(v.replace(",", ".")) <= 100), "0 sampai 100, maksimal 2 angka di belakang koma");
const skemaSetelan = z.object({
  taxPercent: persen,
  taxInclusive: z.boolean(),
  servicePercent: persen,
  receiptHeader: z.string().max(255, "Maksimal 255 karakter"),
  receiptFooter: z.string().max(255, "Maksimal 255 karakter"),
  wifiInfo: z.string().max(255, "Maksimal 255 karakter"),
  socialMedia: z.string().max(255, "Maksimal 255 karakter"),
});
type NilaiSetelan = z.infer<typeof skemaSetelan>;

const toNum = (v: string) => (v.trim() === "" ? 0 : Number(v.replace(",", ".")));

/** Dialog pengaturan outlet: pajak, service, struk, wifi, sosmed -> PATCH /outlets/:id/settings. */
export function OutletSettingsDialog({ open, onOpenChange, outlet }: { open: boolean; onOpenChange: (o: boolean) => void; outlet: Outlet | null }) {
  const qc = useQueryClient();
  const form = useForm<NilaiSetelan>({
    resolver: zodResolver(skemaSetelan),
    defaultValues: { taxPercent: "", taxInclusive: false, servicePercent: "", receiptHeader: "", receiptFooter: "", wifiInfo: "", socialMedia: "" },
  });
  const { register, handleSubmit, reset, setValue, control, setError, formState } = form;

  const taxInclusive = useWatch({ control, name: "taxInclusive" });

  useEffect(() => {
    if (open && outlet) {
      const s = outlet.settings ?? {};
      reset({
        taxPercent: s.taxPercent !== undefined ? String(s.taxPercent) : "",
        taxInclusive: s.taxInclusive ?? false,
        servicePercent: s.servicePercent !== undefined ? String(s.servicePercent) : "",
        receiptHeader: s.receiptHeader ?? "",
        receiptFooter: s.receiptFooter ?? "",
        wifiInfo: s.wifiInfo ?? "",
        socialMedia: s.socialMedia ?? "",
      });
    }
  }, [open, outlet, reset]);

  const simpan = useMutation({
    mutationFn: (v: NilaiSetelan) =>
      api.outlets.updateSettings(outlet!.id, {
        taxPercent: toNum(v.taxPercent),
        taxInclusive: v.taxInclusive,
        servicePercent: toNum(v.servicePercent),
        receiptHeader: v.receiptHeader,
        receiptFooter: v.receiptFooter,
        wifiInfo: v.wifiInfo,
        socialMedia: v.socialMedia,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: qk.outlets });
      toast.success("Pengaturan outlet disimpan.");
      onOpenChange(false);
    },
    onError: (e) => {
      const fe = fieldErrors(e);
      const kunci = Object.keys(fe).filter((k) => k in skemaSetelan.shape);
      kunci.forEach((k) => setError(k as keyof NilaiSetelan, { message: fe[k] }));
      if (!kunci.length) toast.error(pesanError(e));
    },
  });

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={`Pengaturan ${outlet?.name ?? "outlet"}`}
      description="Berlaku untuk transaksi dan struk di outlet ini."
    >
      <form onSubmit={handleSubmit((v) => simpan.mutate(v))} className="space-y-4" noValidate>
        {outlet && <OutletLogoField key={outlet.id} outlet={outlet} />}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Pajak (%)" htmlFor="s-tax" error={formState.errors.taxPercent?.message} hint="Mis. 11 untuk PPN 11%">
            <Input id="s-tax" inputMode="decimal" className="h-9" placeholder="0" {...register("taxPercent")} />
          </Field>
          <Field label="Biaya layanan / service (%)" htmlFor="s-service" error={formState.errors.servicePercent?.message}>
            <Input id="s-service" inputMode="decimal" className="h-9" placeholder="0" {...register("servicePercent")} />
          </Field>
        </div>
        <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
          <div>
            <div className="text-sm font-medium">Harga sudah termasuk pajak</div>
            <p className="text-xs text-muted-foreground">Nyalakan kalau harga jual yang kamu isi sudah memuat pajak.</p>
          </div>
          <Switch checked={taxInclusive} onCheckedChange={(c) => setValue("taxInclusive", c, { shouldDirty: true })} aria-label="Harga sudah termasuk pajak" />
        </div>
        <Field label="Header struk" htmlFor="s-header" error={formState.errors.receiptHeader?.message}>
          <Textarea id="s-header" rows={2} placeholder="Mis. nama toko dan alamat" {...register("receiptHeader")} />
        </Field>
        <Field label="Footer struk" htmlFor="s-footer" error={formState.errors.receiptFooter?.message}>
          <Textarea id="s-footer" rows={2} placeholder="Mis. Terima kasih sudah mampir!" {...register("receiptFooter")} />
        </Field>
        <Field label="Info wifi" htmlFor="s-wifi" error={formState.errors.wifiInfo?.message}>
          <Input id="s-wifi" className="h-9" placeholder="Nama wifi / password" {...register("wifiInfo")} />
        </Field>
        <Field label="Sosial media" htmlFor="s-sosmed" error={formState.errors.socialMedia?.message}>
          <Input id="s-sosmed" className="h-9" placeholder="@akunmu" {...register("socialMedia")} />
        </Field>
        <Button type="submit" className="w-full" size="lg" disabled={simpan.isPending}>
          {simpan.isPending ? "Menyimpan..." : "Simpan pengaturan"}
        </Button>
      </form>
    </FormDialog>
  );
}
