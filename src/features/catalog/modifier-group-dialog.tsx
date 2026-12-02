"use client";

import { useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { PlusIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Field } from "@/components/shared/field";
import { FormDialog } from "@/components/shared/form-dialog";
import { MoneyInput } from "@/components/shared/money-input";
import { api, type ModifierGroup } from "@/lib/api";
import { fieldErrors, pesanError } from "@/lib/errors";
import { qk } from "@/lib/queries";

const angka = (maks: number) => z.string().refine((v) => /^\d+$/.test(v) && Number(v) <= maks, `Angka 0 sampai ${maks}`);

const skema = z
  .object({
    name: z.string().trim().min(1, "Isi nama grup").max(100, "Maksimal 100 karakter"),
    required: z.boolean(),
    minSelect: angka(50),
    maxSelect: angka(50),
    options: z.array(
      z.object({
        id: z.string().optional(),
        name: z.string().trim().min(1, "Isi nama opsi").max(100, "Maksimal 100 karakter"),
        priceDelta: z.number().int().optional(),
      }),
    ),
  })
  .superRefine((v, ctx) => {
    const min = Number(v.minSelect);
    const max = Number(v.maxSelect);
    if (max < 1) ctx.addIssue({ code: "custom", path: ["maxSelect"], message: "Minimal 1" });
    if (min > max) ctx.addIssue({ code: "custom", path: ["minSelect"], message: "Tidak boleh lebih besar dari maksimal" });
    if (v.required && min < 1) ctx.addIssue({ code: "custom", path: ["minSelect"], message: "Grup wajib dipilih: minimal 1" });
    if (v.options.length === 0) ctx.addIssue({ code: "custom", path: ["options"], message: "Tambah minimal satu opsi" });
  });
type Nilai = z.infer<typeof skema>;

/**
 * Tambah / ubah grup modifier + opsinya. Saat ubah, opsi di-diff terhadap data awal:
 * baru -> POST, berubah -> PATCH, dihapus -> DELETE.
 */
export function ModifierGroupDialog({ open, onOpenChange, group }: { open: boolean; onOpenChange: (o: boolean) => void; group?: ModifierGroup }) {
  const qc = useQueryClient();
  const form = useForm<Nilai>({
    resolver: zodResolver(skema),
    defaultValues: { name: "", required: false, minSelect: "0", maxSelect: "1", options: [{ name: "", priceDelta: 0 }] },
  });
  const { register, handleSubmit, reset, control, setError, getValues, setValue, formState } = form;
  const opsi = useFieldArray({ control, name: "options" });

  useEffect(() => {
    if (!open) return;
    reset(
      group
        ? {
            name: group.name,
            required: group.required,
            minSelect: String(group.minSelect),
            maxSelect: String(group.maxSelect),
            options: group.options.map((o) => ({ id: o.id, name: o.name, priceDelta: o.priceDelta })),
          }
        : { name: "", required: false, minSelect: "0", maxSelect: "1", options: [{ name: "", priceDelta: 0 }] },
    );
  }, [open, group, reset]);

  const simpan = useMutation({
    mutationFn: async (v: Nilai) => {
      const base = { name: v.name, required: v.required, minSelect: Number(v.minSelect), maxSelect: Number(v.maxSelect) };
      if (!group) {
        return api.modifierGroups.create({
          ...base,
          options: v.options.map((o, i) => ({ name: o.name, priceDelta: o.priceDelta ?? 0, sortOrder: i })),
        });
      }
      await api.modifierGroups.update(group.id, base);
      const awal = new Map(group.options.map((o) => [o.id, o]));
      const sisa = new Set(v.options.map((o) => o.id).filter(Boolean));
      for (const o of group.options) if (!sisa.has(o.id)) await api.modifierGroups.removeOption(group.id, o.id);
      for (const [i, o] of v.options.entries()) {
        const body = { name: o.name, priceDelta: o.priceDelta ?? 0, sortOrder: i };
        if (!o.id) await api.modifierGroups.addOption(group.id, body);
        else {
          const lama = awal.get(o.id);
          if (lama && (lama.name !== body.name || lama.priceDelta !== body.priceDelta || lama.sortOrder !== i)) {
            await api.modifierGroups.updateOption(group.id, o.id, body);
          }
        }
      }
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: qk.modifierGroups });
      void qc.invalidateQueries({ queryKey: qk.products });
      toast.success(group ? "Grup modifier diperbarui." : "Grup modifier ditambahkan.");
      onOpenChange(false);
    },
    onError: (e) => {
      const fe = fieldErrors(e);
      const adaNama = fe.name;
      if (adaNama) setError("name", { message: adaNama });
      else toast.error(pesanError(e));
    },
  });

  const required = useWatch({ control, name: "required" });

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={group ? "Ubah grup modifier" : "Tambah grup modifier"}
      description="Contoh: grup Level gula dengan opsi Normal, Less sugar, dan Extra."
    >
      <form onSubmit={handleSubmit((v) => simpan.mutate(v))} className="space-y-4" noValidate>
        <Field label="Nama grup" htmlFor="m-name" error={formState.errors.name?.message}>
          <Input id="m-name" className="h-9" autoFocus {...register("name")} />
        </Field>
        <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
          <div>
            <div className="text-sm font-medium">Wajib dipilih</div>
            <p className="text-xs text-muted-foreground">Kasir harus memilih minimal satu opsi.</p>
          </div>
          <Switch
            checked={required}
            onCheckedChange={(c) => {
              setValue("required", c, { shouldDirty: true });
              if (c && Number(getValues("minSelect")) < 1) setValue("minSelect", "1");
            }}
            aria-label="Wajib dipilih"
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Minimal pilih" htmlFor="m-min" error={formState.errors.minSelect?.message}>
            <Input id="m-min" inputMode="numeric" className="h-9" {...register("minSelect")} />
          </Field>
          <Field label="Maksimal pilih" htmlFor="m-max" error={formState.errors.maxSelect?.message}>
            <Input id="m-max" inputMode="numeric" className="h-9" {...register("maxSelect")} />
          </Field>
        </div>

        <div className="space-y-2">
          <div className="text-sm font-medium">Opsi</div>
          {opsi.fields.map((f, i) => (
            <div key={f.id} className="flex items-start gap-2">
              <Field label="" className="min-w-0 flex-1 [&>label]:sr-only" error={formState.errors.options?.[i]?.name?.message}>
                <Input aria-label={`Nama opsi ${i + 1}`} placeholder="Nama opsi" className="h-9" {...register(`options.${i}.name`)} />
              </Field>
              <Controller
                control={control}
                name={`options.${i}.priceDelta`}
                render={({ field }) => (
                  <MoneyInput className="w-32 shrink-0" aria-label={`Selisih harga opsi ${i + 1}`} allowNegative value={field.value} onChange={field.onChange} placeholder="0" />
                )}
              />
              <Button type="button" variant="ghost" size="icon" aria-label={`Hapus opsi ${i + 1}`} onClick={() => opsi.remove(i)}>
                <Trash2Icon className="text-destructive" />
              </Button>
            </div>
          ))}
          {typeof formState.errors.options?.message === "string" && <p className="text-xs text-destructive">{formState.errors.options.message}</p>}
          {formState.errors.options?.root?.message && <p className="text-xs text-destructive">{formState.errors.options.root.message}</p>}
          <p className="text-xs text-muted-foreground">Selisih harga boleh minus (mis. -2.000 untuk diskon opsi).</p>
          <Button type="button" variant="outline" size="sm" onClick={() => opsi.append({ name: "", priceDelta: 0 })}>
            <PlusIcon /> Tambah opsi
          </Button>
        </div>

        <Button type="submit" className="w-full" size="lg" disabled={simpan.isPending}>
          {simpan.isPending ? "Menyimpan..." : "Simpan"}
        </Button>
      </form>
    </FormDialog>
  );
}
