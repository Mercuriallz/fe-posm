/**
 * Satu-satunya tempat pemetaan error backend `{code,message,details}` ke teks Indonesia.
 * Selalu pakai `code` yang stabil, bukan teks `message` dari backend.
 */

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** Teks ramah per kode error backend (lihat ErrorCode di be-pos). */
export const PESAN_ERROR: Record<string, string> = {
  VALIDATION_FAILED: "Ada isian yang belum valid. Cek lagi ya.",
  UNAUTHORIZED: "Sesi kamu sudah habis. Silakan masuk lagi.",
  FORBIDDEN: "Kamu tidak punya akses untuk aksi ini.",
  NOT_FOUND: "Data tidak ditemukan. Mungkin sudah dihapus.",
  CONFLICT: "Data bentrok dengan yang sudah ada.",
  RATE_LIMITED: "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.",
  INTERNAL: "Server lagi bermasalah. Coba lagi sebentar ya.",
  INVALID_CREDENTIALS: "Email/HP atau password salah.",
  ACCOUNT_DISABLED: "Akun ini dinonaktifkan. Hubungi pemilik usaha.",
  ROLE_NOT_ALLOWED: "Akun kasir masuk lewat aplikasi kasir.",
  INVALID_REFRESH_TOKEN: "Sesi kamu sudah habis. Silakan masuk lagi.",
  OTP_INVALID: "Kode OTP salah. Coba cek lagi.",
  OTP_EXPIRED: "Kode OTP sudah kedaluwarsa. Kirim ulang kode baru.",
  OTP_LOCKED: "Terlalu banyak salah memasukkan kode. Kirim ulang kode baru nanti.",
  OTP_TOO_SOON: "Kode baru baru saja dikirim. Tunggu 60 detik sebelum kirim ulang.",
  VERIFICATION_INVALID: "Verifikasi kontak sudah tidak berlaku. Ulangi dari awal ya.",
  EMAIL_TAKEN: "Email ini sudah terdaftar.",
  PHONE_TAKEN: "Nomor HP ini sudah terdaftar.",
  OUTLET_CODE_TAKEN: "Kode outlet ini sudah dipakai outlet lain.",
  LAST_OUTLET: "Outlet terakhir tidak bisa dihapus. Usaha minimal punya satu outlet.",
  STAFF_ROLE_INVALID: "Peran staf tidak valid untuk outlet yang dipilih.",
  CANNOT_MODIFY_SELF: "Kamu tidak bisa mengubah, menonaktifkan, atau menghapus akunmu sendiri.",
  CANNOT_MODIFY_OWNER: "Akun pemilik tidak bisa diubah dari sini.",
  SKU_TAKEN: "SKU ini sudah dipakai produk lain.",
  BARCODE_TAKEN: "Barcode ini sudah dipakai produk lain.",
  CATEGORY_INVALID: "Kategori tidak valid. Pilih kategori yang masih ada.",
  MODIFIER_GROUP_INVALID: "Grup modifier tidak valid atau pengaturannya (min/maks pilihan) belum cocok.",
  MODIFIER_SELECTION_INVALID: "Pilihan modifier tidak sesuai aturan grupnya.",
  OUTLET_PRICE_INVALID: "Harga/ketersediaan per outlet tidak valid. Cek outlet dan varian yang dipilih.",
  DEVICE_CODE_TAKEN: "Kode perangkat ini sudah dipakai perangkat lain.",
  APPROVAL_INVALID: "PIN penyetuju salah, atau penyetuju bukan manajer/pemilik outlet ini.",
  ORDER_NOT_REFUNDABLE: "Transaksi ini sudah di-refund atau tidak bisa di-refund.",
  IDEMPOTENCY_KEY_IN_USE: "Permintaan yang sama masih diproses. Tunggu sebentar lalu coba lagi.",
  IDEMPOTENCY_KEY_REUSED: "Permintaan tidak bisa diproses. Muat ulang halaman lalu coba lagi.",
  IDEMPOTENCY_KEY_REQUIRED: "Permintaan tidak bisa diproses. Muat ulang halaman lalu coba lagi.",
  IDEMPOTENCY_KEY_INVALID: "Permintaan tidak bisa diproses. Muat ulang halaman lalu coba lagi.",
  NETWORK: "Tidak bisa terhubung ke server. Cek koneksi internetmu.",
};

const DEFAULT_PESAN = "Ada yang salah. Coba lagi ya.";

/** Pesan untuk ditampilkan ke pengguna dari error apa pun. */
export function pesanError(err: unknown): string {
  if (err instanceof ApiError) {
    return PESAN_ERROR[err.code] ?? (err.status >= 500 ? PESAN_ERROR.INTERNAL : DEFAULT_PESAN);
  }
  if (err instanceof TypeError) return PESAN_ERROR.NETWORK;
  return DEFAULT_PESAN;
}

export function isErrorCode(err: unknown, ...codes: string[]): boolean {
  return err instanceof ApiError && codes.includes(err.code);
}

/** Terjemahan pesan class-validator yang umum. */
function terjemahValidasi(msg: string): string {
  if (/should not be empty/.test(msg)) return "Wajib diisi";
  if (/must be an integer/.test(msg)) return "Harus berupa angka bulat";
  if (/must be a number/.test(msg)) return "Harus berupa angka";
  if (/must be an email/.test(msg)) return "Format email belum benar";
  if (/must be a (valid )?UUID/i.test(msg)) return "Pilihan tidak valid";
  const min = msg.match(/must be longer than or equal to (\d+)/);
  if (min) return `Minimal ${min[1]} karakter`;
  const max = msg.match(/must be shorter than or equal to (\d+)/);
  if (max) return `Maksimal ${max[1]} karakter`;
  const minVal = msg.match(/must not be less than (-?\d+)/);
  if (minVal) return `Minimal ${minVal[1]}`;
  const maxVal = msg.match(/must not be greater than (-?\d+)/);
  if (maxVal) return `Maksimal ${maxVal[1]}`;
  // Pesan backend yang sudah berbahasa Indonesia dipakai apa adanya.
  return msg;
}

/**
 * Ubah `details` VALIDATION_FAILED (array string "path pesan") jadi map field -> pesan.
 * Contoh: "variants.0.price must be an integer number" -> { "variants.0.price": "Harus berupa angka bulat" }.
 */
export function fieldErrors(err: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (!(err instanceof ApiError) || !Array.isArray(err.details)) return out;
  for (const d of err.details) {
    if (typeof d !== "string") continue;
    const m = d.match(/^([\w.[\]]+)\s+(.*)$/);
    if (!m) continue;
    const path = m[1].replace(/\[(\d+)\]/g, ".$1");
    if (!out[path]) out[path] = terjemahValidasi(m[2]);
  }
  return out;
}
