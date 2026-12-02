"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Field } from "@/components/shared/field";
import { authApi, type BusinessType, type Timezone } from "@/lib/api";
import { isErrorCode, pesanError } from "@/lib/errors";

const COOLDOWN_DETIK = 60;

const skemaKontak = z.object({ target: z.string().trim().min(3, "Isi email atau nomor HP") });
const skemaKode = z.object({ code: z.string().trim().regex(/^\d{4,8}$/, "Kode berupa angka") });
const skemaAkun = z
  .object({
    name: z.string().trim().min(1, "Isi namamu").max(100),
    password: z.string().min(8, "Minimal 8 karakter").max(100),
    konfirmasi: z.string(),
  })
  .refine((v) => v.password === v.konfirmasi, { path: ["konfirmasi"], message: "Password tidak sama" });
const skemaUsaha = z.object({
  businessName: z.string().trim().min(1, "Isi nama usaha").max(100),
  businessType: z.enum(["FNB", "RETAIL", "SERVICE"]),
  outletName: z.string().trim().min(1, "Isi nama outlet").max(100),
  timezone: z.enum(["Asia/Jakarta", "Asia/Makassar", "Asia/Jayapura"]),
});

const LANGKAH = ["Kontak", "Akun", "Usaha"];

function Galat({ pesan }: { pesan: string | null }) {
  if (!pesan) return null;
  return (
    <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
      {pesan}
    </p>
  );
}

/** Wizard daftar 3 langkah: kontak + OTP -> data akun -> usaha & outlet. */
export default function HalamanDaftar() {
  const [langkah, setLangkah] = useState(0);
  const [target, setTarget] = useState("");
  // Token verifikasi hanya di memori komponen (tidak disimpan di storage).
  const [verificationToken, setVerificationToken] = useState("");
  const [akun, setAkun] = useState<{ name: string; password: string } | null>(null);

  return (
    <>
      <ol className="mb-6 flex items-center gap-2" aria-label="Langkah pendaftaran">
        {LANGKAH.map((l, i) => (
          <li key={l} className="flex flex-1 items-center gap-2" aria-current={i === langkah ? "step" : undefined}>
            <span
              className={`flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-medium ${
                i <= langkah ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
              }`}
            >
              {i + 1}
            </span>
            <span className={`text-sm ${i === langkah ? "font-medium" : "text-muted-foreground"}`}>{l}</span>
            {i < LANGKAH.length - 1 && <span className="h-px flex-1 bg-border" />}
          </li>
        ))}
      </ol>

      {langkah === 0 && (
        <LangkahKontak
          onVerified={(t, token) => {
            setTarget(t);
            setVerificationToken(token);
            setLangkah(1);
          }}
        />
      )}
      {langkah === 1 && (
        <LangkahAkun
          target={target}
          awal={akun}
          onNext={(a) => {
            setAkun(a);
            setLangkah(2);
          }}
        />
      )}
      {langkah === 2 && akun && (
        <LangkahUsaha
          verificationToken={verificationToken}
          akun={akun}
          onBack={() => setLangkah(1)}
          onExpired={() => {
            toast.error("Verifikasi kontakmu sudah tidak berlaku. Ulangi dari awal ya.");
            setLangkah(0);
          }}
        />
      )}

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Sudah punya akun?{" "}
        <Link href="/masuk" className="font-medium text-primary hover:underline">
          Masuk
        </Link>
      </p>
    </>
  );
}

function LangkahKontak({ onVerified }: { onVerified: (target: string, token: string) => void }) {
  const [terkirim, setTerkirim] = useState<string | null>(null);
  const [sisa, setSisa] = useState(0);
  const [galat, setGalat] = useState<string | null>(null);
  const formKontak = useForm({ resolver: zodResolver(skemaKontak), defaultValues: { target: "" } });
  const formKode = useForm({ resolver: zodResolver(skemaKode), defaultValues: { code: "" } });

  // Hitung mundur cooldown kirim ulang.
  useEffect(() => {
    if (sisa <= 0) return;
    const t = setTimeout(() => setSisa((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [sisa]);

  async function kirimKode(v: { target: string }) {
    setGalat(null);
    try {
      await authApi.sendOtp({ target: v.target, purpose: "REGISTER" });
      setTerkirim(v.target);
      setSisa(COOLDOWN_DETIK);
      formKode.reset();
      toast.success("Kode OTP dikirim.");
    } catch (e) {
      if (isErrorCode(e, "OTP_TOO_SOON")) setSisa(COOLDOWN_DETIK);
      setGalat(pesanError(e));
    }
  }

  async function verifikasi(v: { code: string }) {
    if (!terkirim) return;
    setGalat(null);
    try {
      const r = await authApi.verifyOtp({ target: terkirim, purpose: "REGISTER", code: v.code });
      onVerified(terkirim, r.verificationToken);
    } catch (e) {
      setGalat(pesanError(e));
    }
  }

  return (
    <div>
      <h1 className="text-xl font-semibold">Daftar</h1>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">Masukkan email atau nomor HP, nanti kami kirim kode verifikasi.</p>

      <form onSubmit={formKontak.handleSubmit(kirimKode)} className="space-y-4" noValidate>
        <Field label="Email atau nomor HP" htmlFor="target" error={formKontak.formState.errors.target?.message}>
          <Input id="target" className="h-9" autoComplete="username" disabled={Boolean(terkirim)} {...formKontak.register("target")} />
        </Field>
        {!terkirim && (
          <>
            <Galat pesan={galat} />
            <Button type="submit" size="lg" className="w-full" disabled={formKontak.formState.isSubmitting}>
              {formKontak.formState.isSubmitting ? "Mengirim..." : "Kirim kode"}
            </Button>
          </>
        )}
      </form>

      {terkirim && (
        <form onSubmit={formKode.handleSubmit(verifikasi)} className="mt-4 space-y-4" noValidate>
          <Field label="Kode OTP" htmlFor="code" error={formKode.formState.errors.code?.message} hint={`Kode dikirim ke ${terkirim}`}>
            <Input id="code" inputMode="numeric" autoComplete="one-time-code" maxLength={8} autoFocus className="h-9 tracking-widest" {...formKode.register("code")} />
          </Field>
          <Galat pesan={galat} />
          <Button type="submit" size="lg" className="w-full" disabled={formKode.formState.isSubmitting}>
            {formKode.formState.isSubmitting ? "Memeriksa..." : "Verifikasi"}
          </Button>
          <div className="flex items-center justify-between text-sm">
            <button type="button" className="text-muted-foreground hover:underline" onClick={() => { setTerkirim(null); setGalat(null); }}>
              Ganti kontak
            </button>
            <button
              type="button"
              disabled={sisa > 0}
              className="font-medium text-primary hover:underline disabled:text-muted-foreground disabled:no-underline"
              onClick={() => void kirimKode({ target: terkirim })}
            >
              {sisa > 0 ? `Kirim ulang (${sisa}d)` : "Kirim ulang kode"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

function LangkahAkun({
  target,
  awal,
  onNext,
}: {
  target: string;
  awal: { name: string; password: string } | null;
  onNext: (a: { name: string; password: string }) => void;
}) {
  const form = useForm({
    resolver: zodResolver(skemaAkun),
    defaultValues: { name: awal?.name ?? "", password: awal?.password ?? "", konfirmasi: awal?.password ?? "" },
  });
  const { register, formState } = form;
  return (
    <form onSubmit={form.handleSubmit((v) => onNext({ name: v.name, password: v.password }))} className="space-y-4" noValidate>
      <div>
        <h1 className="text-xl font-semibold">Data akunmu</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Kontak <span className="font-medium text-foreground">{target}</span> sudah terverifikasi.
        </p>
      </div>
      <Field label="Nama kamu" htmlFor="name" error={formState.errors.name?.message}>
        <Input id="name" autoComplete="name" autoFocus className="h-9" {...register("name")} />
      </Field>
      <Field label="Password" htmlFor="password" error={formState.errors.password?.message} hint="Minimal 8 karakter">
        <Input id="password" type="password" autoComplete="new-password" className="h-9" {...register("password")} />
      </Field>
      <Field label="Ulangi password" htmlFor="konfirmasi" error={formState.errors.konfirmasi?.message}>
        <Input id="konfirmasi" type="password" autoComplete="new-password" className="h-9" {...register("konfirmasi")} />
      </Field>
      <Button type="submit" size="lg" className="w-full">
        Lanjut
      </Button>
    </form>
  );
}

function LangkahUsaha({
  verificationToken,
  akun,
  onBack,
  onExpired,
}: {
  verificationToken: string;
  akun: { name: string; password: string };
  onBack: () => void;
  onExpired: () => void;
}) {
  const router = useRouter();
  const [galat, setGalat] = useState<string | null>(null);
  const form = useForm({
    resolver: zodResolver(skemaUsaha),
    defaultValues: { businessName: "", businessType: "FNB" as BusinessType, outletName: "", timezone: "Asia/Jakarta" as Timezone },
  });
  const { register, formState } = form;

  async function kirim(v: z.infer<typeof skemaUsaha>) {
    setGalat(null);
    try {
      await authApi.register({ verificationToken, name: akun.name, password: akun.password, ...v });
      toast.success("Akun jadi! Yuk lengkapi usahamu.");
      router.replace("/setup");
      router.refresh();
    } catch (e) {
      if (isErrorCode(e, "VERIFICATION_INVALID")) return onExpired();
      setGalat(pesanError(e));
    }
  }

  return (
    <form onSubmit={form.handleSubmit(kirim)} className="space-y-4" noValidate>
      <div>
        <h1 className="text-xl font-semibold">Usaha & outlet pertama</h1>
        <p className="mt-1 text-sm text-muted-foreground">Outlet bisa ditambah lagi nanti.</p>
      </div>
      <Field label="Nama usaha" htmlFor="businessName" error={formState.errors.businessName?.message}>
        <Input id="businessName" autoFocus className="h-9" {...register("businessName")} />
      </Field>
      <Field label="Jenis usaha" htmlFor="businessType">
        <NativeSelect id="businessType" {...register("businessType")}>
          <option value="FNB">Makanan & minuman</option>
          <option value="RETAIL">Toko / retail</option>
          <option value="SERVICE">Jasa</option>
        </NativeSelect>
      </Field>
      <Field label="Nama outlet pertama" htmlFor="outletName" error={formState.errors.outletName?.message}>
        <Input id="outletName" className="h-9" {...register("outletName")} />
      </Field>
      <Field label="Zona waktu" htmlFor="timezone">
        <NativeSelect id="timezone" {...register("timezone")}>
          <option value="Asia/Jakarta">WIB (Jakarta)</option>
          <option value="Asia/Makassar">WITA (Makassar)</option>
          <option value="Asia/Jayapura">WIT (Jayapura)</option>
        </NativeSelect>
      </Field>
      <Galat pesan={galat} />
      <div className="flex gap-2">
        <Button type="button" variant="outline" size="lg" onClick={onBack} disabled={formState.isSubmitting}>
          Kembali
        </Button>
        <Button type="submit" size="lg" className="flex-1" disabled={formState.isSubmitting}>
          {formState.isSubmitting ? "Membuat akun..." : "Buat akun"}
        </Button>
      </div>
    </form>
  );
}
