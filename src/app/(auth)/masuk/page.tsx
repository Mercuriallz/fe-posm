"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/shared/field";
import { authApi } from "@/lib/api";
import { pesanError } from "@/lib/errors";

const skema = z.object({
  identifier: z.string().trim().min(1, "Isi email atau nomor HP"),
  password: z.string().min(1, "Isi password"),
});
type Nilai = z.infer<typeof skema>;

/** Hanya izinkan redirect ke path internal (cegah open redirect). */
function amankanNext(next: string | null): string {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

function FormMasuk() {
  const router = useRouter();
  const params = useSearchParams();
  const [galat, setGalat] = useState<string | null>(null);
  const form = useForm<Nilai>({ resolver: zodResolver(skema), defaultValues: { identifier: "", password: "" } });
  const { register, handleSubmit, formState } = form;

  async function kirim(v: Nilai) {
    setGalat(null);
    try {
      await authApi.login(v);
      router.replace(amankanNext(params.get("next")));
      router.refresh();
    } catch (e) {
      setGalat(pesanError(e));
    }
  }

  return (
    <>
      <h1 className="text-xl font-semibold">Masuk</h1>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">Masuk untuk kelola usahamu.</p>
      <form onSubmit={handleSubmit(kirim)} className="space-y-4" noValidate>
        <Field label="Email atau nomor HP" htmlFor="identifier" error={formState.errors.identifier?.message}>
          <Input id="identifier" autoComplete="username" autoFocus className="h-9" {...register("identifier")} />
        </Field>
        <Field label="Password" htmlFor="password" error={formState.errors.password?.message}>
          <Input id="password" type="password" autoComplete="current-password" className="h-9" {...register("password")} />
        </Field>
        {galat && (
          <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {galat}
          </p>
        )}
        <Button type="submit" size="lg" className="w-full" disabled={formState.isSubmitting}>
          {formState.isSubmitting ? "Memproses..." : "Masuk"}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Belum punya akun?{" "}
        <Link href="/daftar" className="font-medium text-primary hover:underline">
          Daftar gratis
        </Link>
      </p>
    </>
  );
}

export default function HalamanMasuk() {
  return (
    <Suspense>
      <FormMasuk />
    </Suspense>
  );
}
