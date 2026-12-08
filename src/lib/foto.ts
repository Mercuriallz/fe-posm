/** Aturan foto produk (sama dengan backend): JPEG/PNG/WebP, maks 5 MiB. Backend tetap memeriksa isi berkas. */
export const TIPE_FOTO = ["image/jpeg", "image/png", "image/webp"];
export const MAKS_FOTO = 5 * 1024 * 1024;

/** Pesan galat bila berkas tak memenuhi aturan; null bila boleh diunggah. */
export function galatFoto(file: { type: string; size: number }): string | null {
  if (!TIPE_FOTO.includes(file.type)) return "Format harus JPEG, PNG, atau WebP.";
  if (file.size > MAKS_FOTO) return "Ukuran foto maksimal 5 MB.";
  return null;
}
