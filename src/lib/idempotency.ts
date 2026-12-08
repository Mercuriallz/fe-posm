/**
 * Idempotency-Key untuk aksi tulis yang tidak boleh terjadi dua kali (refund, kirim struk).
 * Satu kunci dipegang per niat pengguna: dipakai ulang saat hasilnya belum pasti (jaringan putus, 5xx,
 * 409 sedang diproses) supaya backend tidak menjalankan aksi dua kali; diganti hanya setelah
 * kegagalan pasti (4xx lain) atau sukses.
 */
import { ApiError } from "@/lib/errors";

export function kunciBaru(): string {
  return crypto.randomUUID();
}

/** Apakah kegagalan ini pasti (server menolak), sehingga percobaan berikutnya boleh pakai kunci baru. */
export function gagalPasti(err: unknown): boolean {
  if (!(err instanceof ApiError)) return false; // jaringan putus / tak diketahui: hasil belum pasti
  if (err.status >= 500) return false;
  if (err.code === "IDEMPOTENCY_KEY_IN_USE") return false; // aksi yang sama masih berjalan
  return true;
}

/** Pemegang kunci: `ambil()` memberi kunci saat ini (dibuat bila belum ada), `setelah(err?)` memutuskan dibuang atau tidak. */
export function buatPemegangKunci(buat: () => string = kunciBaru) {
  let kunci: string | null = null;
  return {
    ambil(): string {
      kunci ??= buat();
      return kunci;
    },
    /** Panggil dengan error bila gagal; tanpa argumen berarti sukses. */
    setelah(err?: unknown) {
      if (err === undefined || gagalPasti(err)) kunci = null;
    },
    /** Isi aksi berubah (mis. alasan diedit): kunci lama tak boleh dipakai untuk isi berbeda. */
    reset() {
      kunci = null;
    },
  };
}
