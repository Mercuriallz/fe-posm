"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Controller, useFieldArray, useForm, useWatch, type UseFormSetError } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { PlusIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "@/components/shared/field";
import { MoneyInput } from "@/components/shared/money-input";
import { api, type Product } from "@/lib/api";
import { ApiError, fieldErrors, isErrorCode, pesanError } from "@/lib/errors";
import { qk, useCategories, useModifierGroups } from "@/lib/queries";

const rupiah = z.number({ error: "Isi harga" }).int("Harus bilangan bulat").min(0, "Tidak boleh minus").max(1_000_000_000_000, "Terlalu besar");
const rupiahOpsional = z.number().int().min(0, "Tidak boleh minus").max(1_000_000_000_000, "Terlalu besar").optional();

const skema = z.object({
  name: z.string().trim().min(1, "Isi nama produk").max(150, "Maksimal 150 karakter"),
  categoryId: z.string(),
  description: z.string().max(1000, "Maksimal 1000 karakter"),
  sku: z.string().trim().max(60, "Maksimal 60 karakter"),
  barcode: z.string().trim().max(60, "Maksimal 60 karakter"),
  price: rupiah,
  cost: rupiahOpsional,
  // TODO: ganti field URL dengan upload foto setelah backend punya presigned URL upload.
  imageUrl: z.string().trim().max(500, "Maksimal 500 karakter").refine((v) => v === "" || /^https?:\/\//.test(v), "Harus diawali http:// atau https://"),
  isActive: z.boolean(),
  variants: z.array(
    z.object({
      id: z.string().optional(),
      name: z.string().trim().min(1, "Isi nama varian").max(150),
      sku: z.string().trim().max(60, "Maksimal 60 karakter"),
      barcode: z.string().trim().max(60, "Maksimal 60 karakter"),
      price: rupiah,
      cost: rupiahOpsional,
      isActive: z.boolean(),
    }),
  ).max(50, "Maksimal 50 varian"),
  modifierGroupIds: z.array(z.string()).max(20, "Maksimal 20 grup"),
});
type Nilai = z.infer<typeof skema>;

const kosongKeUndef = (s: string) => (s === "" ? undefined : s);

function nilaiAwal(p?: Product): Nilai {
  return {
    name: p?.name ?? "",
    categoryId: p?.categoryId ?? "",
    description: p?.description ?? "",
    sku: p?.sku ?? "",
    barcode: p?.barcode ?? "",
    price: (p?.price ?? undefined) as number,
    cost: p?.cost ? p.cost : undefined,
    imageUrl: p?.imageUrl ?? "",
    isActive: p?.isActive ?? true,
    variants: (p?.variants ?? []).map((v) => ({
      id: v.id,
      name: v.name,
      sku: v.sku ?? "",
      barcode: v.barcode ?? "",
      price: v.price,
      cost: v.cost ?? undefined,
      isActive: v.isActive,
    })),
    modifierGroupIds: (p?.modifierGroups ?? []).map((m) => m.groupId),
  };
}

/** Galat saat memproses baris varian tertentu, supaya error SKU/barcode muncul di baris yang tepat. */
class VariantStepError extends Error {
  constructor(public index: number, public cause_: unknown) {
    super("variant");
  }
}

/** Pasang error SKU_TAKEN/BARCODE_TAKEN ke field form yang sesuai. Return true bila tertangani. */
function pasangErrorUnik(e: unknown, values: Nilai, setError: UseFormSetError<Nilai>, varianIndex?: number): boolean {
  const asli = e instanceof VariantStepError ? e.cause_ : e;
  const idx = e instanceof VariantStepError ? e.index : varianIndex;
  if (!isErrorCode(asli, "SKU_TAKEN", "BARCODE_TAKEN")) return false;
  const field = (asli as ApiError).code === "SKU_TAKEN" ? "sku" : "barcode";
  const pesan = pesanError(asli);

  if (idx !== undefined) {
    setError(`variants.${idx}.${field}`, { message: pesan });
    return true;
  }
  // Satu request (tambah produk): backend tidak menyebut sumbernya. Cari kandidat yang terisi.
  const kandidatProduk = values[field] !== "";
  const kandidatVarian = values.variants.map((v, i) => (v[field] !== "" ? i : -1)).filter((i) => i >= 0);
  if (kandidatProduk && kandidatVarian.length === 0) setError(field, { message: pesan });
  else if (!kandidatProduk && kandidatVarian.length === 1) setError(`variants.${kandidatVarian[0]}.${field}`, { message: pesan });
  else {
    setError(field, { message: pesan });
    kandidatVarian.forEach((i) => setError(`variants.${i}.${field}`, { message: pesan }));
  }
  return true;
}

/** Form tambah/ubah produk. Mode ubah: product diisi. */
export function ProductForm({ product, canWrite, onSaved }: { product?: Product; canWrite: boolean; onSaved?: () => void }) {
  const router = useRouter();
  const qc = useQueryClient();
  const { data: kategori = [] } = useCategories();
  const { data: grupModifier = [] } = useModifierGroups();
  const [galatUmum, setGalatUmum] = useState<string | null>(null);

  const form = useForm<Nilai>({ resolver: zodResolver(skema), defaultValues: nilaiAwal(product) });
  const { register, handleSubmit, control, setError, setValue, formState } = form;
  const varian = useFieldArray({ control, name: "variants" });
  const idsTerpilih = useWatch({ control, name: "modifierGroupIds" });
  const aktif = useWatch({ control, name: "isActive" });

  const simpan = useMutation({
    mutationFn: async (v: Nilai) => {
      const dasar = {
        name: v.name,
        description: v.description,
        sku: kosongKeUndef(v.sku),
        barcode: kosongKeUndef(v.barcode),
        price: v.price,
        cost: v.cost ?? 0,
        imageUrl: v.imageUrl,
        isActive: v.isActive,
      };

      if (!product) {
        return api.products.create({
          ...dasar,
          description: kosongKeUndef(v.description),
          imageUrl: kosongKeUndef(v.imageUrl),
          categoryId: kosongKeUndef(v.categoryId),
          variants: v.variants.map((x, i) => ({
            name: x.name,
            sku: kosongKeUndef(x.sku),
            barcode: kosongKeUndef(x.barcode),
            price: x.price,
            cost: x.cost,
            sortOrder: i,
          })),
          modifierGroupIds: v.modifierGroupIds,
        });
      }

      // Mode ubah: produk dulu, lalu varian (tambah/ubah/hapus), lalu grup modifier.
      await api.products.update(product.id, { ...dasar, categoryId: v.categoryId === "" ? null : v.categoryId });

      const adaDiForm = new Set(v.variants.map((x) => x.id).filter(Boolean));
      for (const lama of product.variants) {
        if (!adaDiForm.has(lama.id)) await api.products.removeVariant(product.id, lama.id);
      }
      for (const [i, x] of v.variants.entries()) {
        try {
          if (!x.id) {
            await api.products.addVariant(product.id, { name: x.name, sku: kosongKeUndef(x.sku), barcode: kosongKeUndef(x.barcode), price: x.price, cost: x.cost, sortOrder: i });
          } else {
            const lama = product.variants.find((p) => p.id === x.id);
            const berubah =
              !lama ||
              lama.name !== x.name ||
              (lama.sku ?? "") !== x.sku ||
              (lama.barcode ?? "") !== x.barcode ||
              lama.price !== x.price ||
              (lama.cost ?? undefined) !== x.cost ||
              lama.isActive !== x.isActive ||
              lama.sortOrder !== i;
            if (berubah) {
              await api.products.updateVariant(product.id, x.id, {
                name: x.name,
                sku: kosongKeUndef(x.sku),
                barcode: kosongKeUndef(x.barcode),
                price: x.price,
                cost: x.cost,
                isActive: x.isActive,
                sortOrder: i,
              });
            }
          }
        } catch (e) {
          throw new VariantStepError(i, e);
        }
      }

      const awalIds = (product.modifierGroups ?? []).map((m) => m.groupId).sort().join(",");
      if (awalIds !== [...v.modifierGroupIds].sort().join(",")) {
        await api.products.setModifierGroups(product.id, { groupIds: v.modifierGroupIds });
      }
      return product;
    },
    onSuccess: async (hasil) => {
      await qc.invalidateQueries({ queryKey: qk.products });
      if (!product) {
        toast.success("Produk ditambahkan. Atur harga per outlet di sini kalau perlu.");
        router.replace(`/produk/${hasil.id}`);
      } else {
        toast.success("Produk disimpan.");
        onSaved?.();
      }
    },
    onError: (e, v) => {
      setGalatUmum(null);
      // Mode ubah bisa gagal di tengah (mis. produk tersimpan, varian gagal): segarkan data.
      if (product) void qc.invalidateQueries({ queryKey: qk.products });
      if (pasangErrorUnik(e, v, setError)) {
        toast.error("Ada SKU/barcode yang sudah dipakai. Cek isian yang ditandai.");
        return;
      }
      const asli = e instanceof VariantStepError ? e.cause_ : e;
      const fe = fieldErrors(asli);
      let ada = false;
      for (const [k, m] of Object.entries(fe)) {
        const path = e instanceof VariantStepError ? `variants.${e.index}.${k}` : k;
        if (path === "name" || path === "price" || path === "cost" || path === "sku" || path === "barcode" || path === "description" || path === "imageUrl" || /^variants\.\d+\./.test(path)) {
          setError(path as keyof Nilai, { message: m });
          ada = true;
        }
      }
      if (isErrorCode(asli, "CATEGORY_INVALID")) setError("categoryId", { message: pesanError(asli) });
      const pesan = pesanError(asli);
      if (!ada) setGalatUmum(pesan);
      toast.error(ada ? "Ada isian yang belum valid." : pesan);
    },
  });

  return (
    <form onSubmit={handleSubmit((v) => simpan.mutate(v))} className="space-y-6" noValidate>
      <fieldset disabled={!canWrite || simpan.isPending} className="space-y-6">
        <section className="space-y-4 rounded-xl border bg-card p-4 sm:p-6">
          <h2 className="font-semibold">Info produk</h2>
          <Field label="Nama produk" htmlFor="p-name" error={formState.errors.name?.message}>
            <Input id="p-name" className="h-9" {...register("name")} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Kategori" htmlFor="p-cat" error={formState.errors.categoryId?.message} hint={kategori.length === 0 ? "Belum ada kategori. Buat dulu di menu Kategori." : undefined}>
              <NativeSelect id="p-cat" {...register("categoryId")}>
                <option value="">Tanpa kategori</option>
                {kategori.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Status" htmlFor="p-aktif">
              <label className="flex h-9 items-center gap-3 text-sm">
                <Controller control={control} name="isActive" render={({ field }) => <Switch id="p-aktif" checked={field.value} onCheckedChange={field.onChange} />} />
                {aktif ? "Aktif, dijual di kasir" : "Nonaktif, disembunyikan dari kasir"}
              </label>
            </Field>
          </div>
          <Field label="Deskripsi" htmlFor="p-desc" error={formState.errors.description?.message}>
            <Textarea id="p-desc" rows={3} {...register("description")} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="SKU" htmlFor="p-sku" error={formState.errors.sku?.message}>
              <Input id="p-sku" className="h-9" {...register("sku")} />
            </Field>
            <Field label="Barcode" htmlFor="p-barcode" error={formState.errors.barcode?.message}>
              <Input id="p-barcode" className="h-9" inputMode="numeric" {...register("barcode")} />
            </Field>
          </div>
          <Field label="Link foto (opsional)" htmlFor="p-img" error={formState.errors.imageUrl?.message} hint="Upload foto belum tersedia. Tempel link gambarnya dulu ya.">
            <Input id="p-img" className="h-9" inputMode="url" placeholder="https://..." {...register("imageUrl")} />
          </Field>
        </section>

        <section className="space-y-4 rounded-xl border bg-card p-4 sm:p-6">
          <h2 className="font-semibold">Harga</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Harga jual" htmlFor="p-price" error={formState.errors.price?.message}>
              <Controller control={control} name="price" render={({ field }) => <MoneyInput id="p-price" value={field.value} onChange={field.onChange} placeholder="0" />} />
            </Field>
            <Field label="Harga modal (opsional)" htmlFor="p-cost" error={formState.errors.cost?.message} hint="Untuk hitung untung. Tidak terlihat kasir.">
              <Controller control={control} name="cost" render={({ field }) => <MoneyInput id="p-cost" value={field.value} onChange={field.onChange} placeholder="0" />} />
            </Field>
          </div>
        </section>

        <section className="space-y-4 rounded-xl border bg-card p-4 sm:p-6">
          <div>
            <h2 className="font-semibold">Varian</h2>
            <p className="text-sm text-muted-foreground">Misalnya ukuran Kecil/Besar atau rasa. Kosongkan kalau produk tidak punya varian.</p>
          </div>
          {varian.fields.map((f, i) => {
            const er = formState.errors.variants?.[i];
            return (
              <div key={f.id} className="space-y-3 rounded-lg border p-3">
                <div className="flex items-start gap-2">
                  <Field label="Nama varian" htmlFor={`v-name-${i}`} className="min-w-0 flex-1" error={er?.name?.message}>
                    <Input id={`v-name-${i}`} className="h-9" placeholder="Mis. Besar" {...register(`variants.${i}.name`)} />
                  </Field>
                  <Button type="button" variant="ghost" size="icon" className="mt-6" aria-label={`Hapus varian ${i + 1}`} onClick={() => varian.remove(i)}>
                    <Trash2Icon className="text-destructive" />
                  </Button>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Harga jual" htmlFor={`v-price-${i}`} error={er?.price?.message}>
                    <Controller control={control} name={`variants.${i}.price`} render={({ field }) => <MoneyInput id={`v-price-${i}`} value={field.value} onChange={field.onChange} placeholder="0" />} />
                  </Field>
                  <Field label="Harga modal (opsional)" htmlFor={`v-cost-${i}`} error={er?.cost?.message}>
                    <Controller control={control} name={`variants.${i}.cost`} render={({ field }) => <MoneyInput id={`v-cost-${i}`} value={field.value} onChange={field.onChange} placeholder="0" />} />
                  </Field>
                  <Field label="SKU varian" htmlFor={`v-sku-${i}`} error={er?.sku?.message}>
                    <Input id={`v-sku-${i}`} className="h-9" {...register(`variants.${i}.sku`)} />
                  </Field>
                  <Field label="Barcode varian" htmlFor={`v-bc-${i}`} error={er?.barcode?.message}>
                    <Input id={`v-bc-${i}`} className="h-9" inputMode="numeric" {...register(`variants.${i}.barcode`)} />
                  </Field>
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <Controller control={control} name={`variants.${i}.isActive`} render={({ field }) => <Checkbox checked={field.value} onCheckedChange={(c) => field.onChange(Boolean(c))} />} />
                  Varian aktif
                </label>
              </div>
            );
          })}
          <Button type="button" variant="outline" size="sm" onClick={() => varian.append({ name: "", sku: "", barcode: "", price: undefined as unknown as number, cost: undefined, isActive: true })}>
            <PlusIcon /> Tambah varian
          </Button>
        </section>

        <section className="space-y-3 rounded-xl border bg-card p-4 sm:p-6">
          <div>
            <h2 className="font-semibold">Modifier</h2>
            <p className="text-sm text-muted-foreground">Pilih grup modifier yang berlaku untuk produk ini.</p>
          </div>
          {grupModifier.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Belum ada grup modifier.{" "}
              <Link href="/produk/modifier" className="font-medium text-primary hover:underline">
                Buat grup modifier
              </Link>
            </p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {grupModifier.map((g) => (
                <label key={g.id} className="flex items-start gap-2 rounded-lg border p-3 text-sm">
                  <Checkbox
                    className="mt-0.5"
                    checked={idsTerpilih.includes(g.id)}
                    onCheckedChange={(c) => setValue("modifierGroupIds", c ? [...idsTerpilih, g.id] : idsTerpilih.filter((x) => x !== g.id), { shouldDirty: true })}
                  />
                  <span>
                    <span className="font-medium">{g.name}</span>
                    <span className="block text-xs text-muted-foreground">{g.options.map((o) => o.name).join(", ")}</span>
                  </span>
                </label>
              ))}
            </div>
          )}
        </section>
      </fieldset>

      {galatUmum && (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {galatUmum}
        </p>
      )}
      {canWrite ? (
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" size="lg" render={<Link href="/produk" />}>
            Batal
          </Button>
          <Button type="submit" size="lg" disabled={simpan.isPending}>
            {simpan.isPending ? "Menyimpan..." : product ? "Simpan perubahan" : "Simpan produk"}
          </Button>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Kamu hanya bisa melihat produk. Perubahan dilakukan oleh pemilik.</p>
      )}
    </form>
  );
}
