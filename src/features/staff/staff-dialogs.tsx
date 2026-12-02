"use client";

import { useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Field } from "@/components/shared/field";
import { FormDialog } from "@/components/shared/form-dialog";
import { api, type Outlet, type Staff } from "@/lib/api";
import { fieldErrors, isErrorCode, pesanError } from "@/lib/errors";
import { qk, useOutlets } from "@/lib/queries";

type PeranPilihan = "" | "MANAGER" | "CASHIER";
type PetaPeran = Record<string, PeranPilihan>;

const PIN = /^\d{4,6}$/;

function dariPeta(peta: PetaPeran) {
  return Object.entries(peta)
    .filter(([, r]) => r !== "")
    .map(([outletId, role]) => ({ outletId, role: role as "MANAGER" | "CASHIER" }));
}
function kePeta(staff: Staff | undefined, outlets: Outlet[]): PetaPeran {
  const peta: PetaPeran = Object.fromEntries(outlets.map((o) => [o.id, "" as PeranPilihan]));
  staff?.outletRoles.forEach((r) => {
    if (r.role !== "OWNER") peta[r.outletId] = r.role;
  });
  return peta;
}

/** Pilih peran staf per outlet (Tidak ditugaskan / Manajer / Kasir). */
function RolesEditor({ outlets, value, onChange }: { outlets: Outlet[]; value: PetaPeran; onChange: (v: PetaPeran) => void }) {
  return (
    <div className="space-y-2">
      {outlets.map((o) => (
        <div key={o.id} className="flex items-center gap-3">
          <label htmlFor={`peran-${o.id}`} className="min-w-0 flex-1 truncate text-sm">
            {o.name}
          </label>
          <NativeSelect id={`peran-${o.id}`} className="w-44" value={value[o.id] ?? ""} onChange={(e) => onChange({ ...value, [o.id]: e.target.value as PeranPilihan })}>
            <option value="">Tidak ditugaskan</option>
            <option value="MANAGER">Manajer</option>
            <option value="CASHIER">Kasir</option>
          </NativeSelect>
        </div>
      ))}
    </div>
  );
}

const skemaStaf = z
  .object({
    name: z.string().trim().min(1, "Isi nama staf").max(100),
    email: z.string().trim().refine((v) => v === "" || z.string().email().safeParse(v).success, "Format email belum benar"),
    phone: z.string().trim().max(20, "Maksimal 20 karakter"),
    password: z.string(),
    pin: z.string().refine((v) => v === "" || PIN.test(v), "PIN 4-6 digit angka"),
    roles: z.record(z.string(), z.enum(["", "MANAGER", "CASHIER"])),
    edit: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if (!v.email && !v.phone) {
      ctx.addIssue({ code: "custom", path: ["email"], message: "Isi email atau nomor HP" });
    }
    if (!v.edit) {
      const adaManajer = Object.values(v.roles).includes("MANAGER");
      if (adaManajer && v.password.length < 8) {
        ctx.addIssue({ code: "custom", path: ["password"], message: "Manajer wajib punya password minimal 8 karakter" });
      }
      if (v.password && v.password.length < 8) {
        ctx.addIssue({ code: "custom", path: ["password"], message: "Minimal 8 karakter" });
      }
    }
  });
type NilaiStaf = z.infer<typeof skemaStaf>;

/** Tambah / ubah data dasar staf. Peran staf yang sudah ada diatur lewat dialog Atur peran. */
export function StaffFormDialog({ open, onOpenChange, staff }: { open: boolean; onOpenChange: (o: boolean) => void; staff?: Staff }) {
  const qc = useQueryClient();
  const { data: outlets = [] } = useOutlets();
  const edit = Boolean(staff);
  const form = useForm<NilaiStaf>({
    resolver: zodResolver(skemaStaf),
    defaultValues: { name: "", email: "", phone: "", password: "", pin: "", roles: {}, edit },
  });
  const { register, handleSubmit, reset, control, setError, formState } = form;

  useEffect(() => {
    if (open)
      reset({
        name: staff?.name ?? "",
        email: staff?.email ?? "",
        phone: staff?.phone ?? "",
        password: "",
        pin: "",
        roles: kePeta(staff, outlets),
        edit,
      });
  }, [open, staff, outlets, edit, reset]);

  const adaManajer = Object.values(useWatch({ control, name: "roles" }) ?? {}).includes("MANAGER");

  const simpan = useMutation({
    mutationFn: (v: NilaiStaf) =>
      staff
        ? api.staff.update(staff.id, { name: v.name, email: v.email || undefined, phone: v.phone || undefined })
        : api.staff.create({
            name: v.name,
            email: v.email || undefined,
            phone: v.phone || undefined,
            password: v.password || undefined,
            pin: v.pin || undefined,
            roles: dariPeta(v.roles),
          }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: qk.staff });
      toast.success(staff ? "Data staf diperbarui." : "Staf ditambahkan.");
      onOpenChange(false);
    },
    onError: (e) => {
      if (isErrorCode(e, "EMAIL_TAKEN")) return setError("email", { message: pesanError(e) });
      if (isErrorCode(e, "PHONE_TAKEN")) return setError("phone", { message: pesanError(e) });
      const fe = fieldErrors(e);
      const kunci = Object.keys(fe).filter((k) => ["name", "email", "phone", "password", "pin"].includes(k));
      kunci.forEach((k) => setError(k as keyof NilaiStaf, { message: fe[k] }));
      if (!kunci.length) toast.error(pesanError(e));
    },
  });

  return (
    <FormDialog open={open} onOpenChange={onOpenChange} title={edit ? "Ubah staf" : "Tambah staf"}>
      <form onSubmit={handleSubmit((v) => simpan.mutate(v))} className="space-y-4" noValidate>
        <Field label="Nama" htmlFor="st-name" error={formState.errors.name?.message}>
          <Input id="st-name" className="h-9" {...register("name")} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Email" htmlFor="st-email" error={formState.errors.email?.message}>
            <Input id="st-email" type="email" autoComplete="off" className="h-9" {...register("email")} />
          </Field>
          <Field label="No. HP" htmlFor="st-phone" error={formState.errors.phone?.message}>
            <Input id="st-phone" inputMode="tel" autoComplete="off" className="h-9" {...register("phone")} />
          </Field>
        </div>
        <p className="-mt-2 text-xs text-muted-foreground">Isi salah satu: email atau nomor HP.</p>

        {!edit && (
          <>
            <div>
              <div className="mb-2 text-sm font-medium">Peran per outlet</div>
              <Controller control={control} name="roles" render={({ field }) => <RolesEditor outlets={outlets} value={field.value} onChange={field.onChange} />} />
              <p className="mt-2 text-xs text-muted-foreground">Manajer masuk lewat dashboard ini, kasir lewat aplikasi kasir.</p>
            </div>
            <Field
              label={adaManajer ? "Password (wajib untuk manajer)" : "Password"}
              htmlFor="st-pass"
              error={formState.errors.password?.message}
              hint="Minimal 8 karakter. Hanya perlu kalau staf masuk ke dashboard."
            >
              <Input id="st-pass" type="password" autoComplete="new-password" className="h-9" {...register("password")} />
            </Field>
            <Field label="PIN kasir" htmlFor="st-pin" error={formState.errors.pin?.message} hint="4-6 digit angka, dipakai kasir di aplikasi kasir.">
              <Input id="st-pin" inputMode="numeric" maxLength={6} autoComplete="off" className="h-9" {...register("pin")} />
            </Field>
          </>
        )}
        <Button type="submit" className="w-full" size="lg" disabled={simpan.isPending}>
          {simpan.isPending ? "Menyimpan..." : "Simpan"}
        </Button>
      </form>
    </FormDialog>
  );
}

/** Atur peran staf per outlet: PUT /staff/:id/roles (mengganti seluruh daftar peran). */
export function StaffRolesDialog({ open, onOpenChange, staff }: { open: boolean; onOpenChange: (o: boolean) => void; staff: Staff | null }) {
  const qc = useQueryClient();
  const { data: outlets = [] } = useOutlets();
  const form = useForm<{ roles: PetaPeran }>({ defaultValues: { roles: {} } });
  const { control, handleSubmit, reset } = form;

  useEffect(() => {
    if (open && staff) reset({ roles: kePeta(staff, outlets) });
  }, [open, staff, outlets, reset]);

  const simpan = useMutation({
    mutationFn: (v: { roles: PetaPeran }) => api.staff.setRoles(staff!.id, { roles: dariPeta(v.roles) }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: qk.staff });
      toast.success("Peran staf diperbarui.");
      onOpenChange(false);
    },
    onError: (e) => toast.error(pesanError(e)),
  });

  return (
    <FormDialog open={open} onOpenChange={onOpenChange} title={`Atur peran ${staff?.name ?? ""}`} description="Pilih peran staf di tiap outlet.">
      <form onSubmit={handleSubmit((v) => simpan.mutate(v))} className="space-y-4">
        <Controller control={control} name="roles" render={({ field }) => <RolesEditor outlets={outlets} value={field.value} onChange={field.onChange} />} />
        <Button type="submit" className="w-full" size="lg" disabled={simpan.isPending}>
          {simpan.isPending ? "Menyimpan..." : "Simpan peran"}
        </Button>
      </form>
    </FormDialog>
  );
}

const skemaPin = z.object({ pin: z.string().regex(PIN, "PIN 4-6 digit angka") });

export function ResetPinDialog({ open, onOpenChange, staff }: { open: boolean; onOpenChange: (o: boolean) => void; staff: Staff | null }) {
  const form = useForm<{ pin: string }>({ resolver: zodResolver(skemaPin), defaultValues: { pin: "" } });
  const { register, handleSubmit, reset, setError, formState } = form;
  useEffect(() => {
    if (open) reset({ pin: "" });
  }, [open, reset]);

  const simpan = useMutation({
    mutationFn: (v: { pin: string }) => api.staff.resetPin(staff!.id, v),
    onSuccess: () => {
      toast.success("PIN baru tersimpan.");
      onOpenChange(false);
    },
    onError: (e) => {
      const fe = fieldErrors(e);
      if (fe.pin) setError("pin", { message: fe.pin });
      else toast.error(pesanError(e));
    },
  });

  return (
    <FormDialog open={open} onOpenChange={onOpenChange} title={`Reset PIN ${staff?.name ?? ""}`} description="PIN lama tidak berlaku lagi setelah diganti.">
      <form onSubmit={handleSubmit((v) => simpan.mutate(v))} className="space-y-4" noValidate>
        <Field label="PIN baru" htmlFor="pin-baru" error={formState.errors.pin?.message} hint="4-6 digit angka">
          <Input id="pin-baru" inputMode="numeric" maxLength={6} autoComplete="off" autoFocus className="h-9" {...register("pin")} />
        </Field>
        <Button type="submit" className="w-full" size="lg" disabled={simpan.isPending}>
          {simpan.isPending ? "Menyimpan..." : "Simpan PIN"}
        </Button>
      </form>
    </FormDialog>
  );
}
