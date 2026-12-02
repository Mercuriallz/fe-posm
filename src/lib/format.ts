/** Format uang & tanggal gaya Indonesia. Uang = integer rupiah (tanpa desimal). */

const rupiahFmt = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });
const angkaFmt = new Intl.NumberFormat("id-ID");

/** 1250000 -> "Rp 1.250.000"; negatif -> "-Rp 5.000". */
export function formatRupiah(n: number | null | undefined): string {
  if (n === null || n === undefined || Number.isNaN(n)) return "-";
  const abs = rupiahFmt.format(Math.abs(Math.trunc(n)));
  return `${n < 0 ? "-" : ""}Rp ${abs}`;
}

/** 25000 -> "25.000" (tanpa awalan Rp, untuk isi input). */
export function formatAngka(n: number): string {
  return angkaFmt.format(n);
}

/**
 * Ubah teks ketikan jadi integer. Hanya digit yang dihitung;
 * `allowNegative` mengizinkan tanda minus di depan. Kosong -> undefined.
 */
export function parseAngka(text: string, allowNegative = false): number | undefined {
  const negatif = allowNegative && text.trim().startsWith("-");
  const digits = text.replace(/\D/g, "");
  if (!digits) return undefined;
  const n = Number(digits);
  if (!Number.isSafeInteger(n)) return undefined;
  return negatif ? -n : n;
}

const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

/** ISO string/Date -> "2 Des 2026" (zona waktu lokal browser). */
export function formatTanggal(value: string | Date | null | undefined): string {
  if (!value) return "-";
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return "-";
  return `${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`;
}
