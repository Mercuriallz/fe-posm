import type { SalesGroupBy, SalesRow } from "@/lib/api/types";

/** Geser tanggal "YYYY-MM-DD" sebanyak `hari` (boleh negatif). Murni kalender, tanpa zona waktu. */
export function geserTanggal(tanggal: string, hari: number): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(tanggal);
  if (!m) return tanggal;
  const t = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) + hari * 86_400_000;
  return new Date(t).toISOString().slice(0, 10);
}

export type PresetRentang = "hari-ini" | "7-hari" | "30-hari" | "bulan-ini";
export const LABEL_PRESET: Record<PresetRentang, string> = {
  "hari-ini": "Hari ini",
  "7-hari": "7 hari terakhir",
  "30-hari": "30 hari terakhir",
  "bulan-ini": "Bulan ini",
};

/** Rentang (inklusif) untuk preset, relatif terhadap `hariIni` ("YYYY-MM-DD"). */
export function rentangPreset(preset: PresetRentang, hariIni: string): { from: string; to: string } {
  switch (preset) {
    case "hari-ini":
      return { from: hariIni, to: hariIni };
    case "7-hari":
      return { from: geserTanggal(hariIni, -6), to: hariIni };
    case "30-hari":
      return { from: geserTanggal(hariIni, -29), to: hariIni };
    case "bulan-ini":
      return { from: `${hariIni.slice(0, 8)}01`, to: hariIni };
  }
}

/** Persen perubahan dibanding periode lalu. Pembanding 0 -> null (tidak bermakna). Dibulatkan ke bilangan bulat. */
export function persenPerubahan(sekarang: number, lalu: number): number | null {
  if (lalu === 0) return null;
  return Math.round(((sekarang - lalu) / Math.abs(lalu)) * 100);
}

export function labelPerubahan(p: number | null): string {
  if (p === null) return "Belum ada pembanding";
  if (p === 0) return "Sama seperti kemarin";
  return `${p > 0 ? "+" : ""}${p}% dari kemarin`;
}

export const OPSI_GRUP: { value: SalesGroupBy; label: string; kolom: string }[] = [
  { value: "day", label: "Per hari", kolom: "Tanggal" },
  { value: "hour", label: "Per jam", kolom: "Jam" },
  { value: "product", label: "Per produk", kolom: "Produk" },
  { value: "category", label: "Per kategori", kolom: "Kategori" },
  { value: "cashier", label: "Per kasir", kolom: "Kasir" },
  { value: "payment", label: "Per metode bayar", kolom: "Metode" },
];

/** Label sumbu tanggal pendek: "2026-12-08" -> "8/12". */
export function labelTanggalPendek(key: string): string {
  const m = /^\d{4}-(\d{2})-(\d{2})$/.exec(key);
  return m ? `${Number(m[2])}/${Number(m[1])}` : key;
}

/** Baris terbesar menurut `net` untuk skala grafik; minimal 1 supaya tidak membagi nol. */
export function nilaiMaks(rows: Pick<SalesRow, "net">[]): number {
  return Math.max(1, ...rows.map((r) => r.net));
}
