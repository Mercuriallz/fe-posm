/** Logika murni untuk tampilan transaksi, shift, dan sinkron ditolak. */
import type { PaymentMethod } from "@/lib/api/types";

export const NAMA_METODE: Record<PaymentMethod, string> = { CASH: "Tunai", QRIS: "QRIS", CARD: "Kartu", OTHER: "Lainnya" };

/** Nama metode bayar; metode tak dikenal ditampilkan apa adanya. */
export function namaMetode(m: string): string {
  return NAMA_METODE[m as PaymentMethod] ?? m;
}

/** Ringkas metode bayar sebuah order: "Tunai", "Tunai + QRIS" (unik, urutan kemunculan). */
export function ringkasMetode(payments: { method: string }[]): string {
  const unik = [...new Set(payments.map((p) => namaMetode(p.method)))];
  return unik.length ? unik.join(" + ") : "-";
}

/** Selisih kas: negatif = kurang, positif = lebih, null = shift belum ditutup. */
export type NadaSelisih = "kurang" | "lebih" | "pas" | "belum";
export function nadaSelisih(selisih: number | null | undefined): NadaSelisih {
  if (selisih === null || selisih === undefined) return "belum";
  if (selisih < 0) return "kurang";
  if (selisih > 0) return "lebih";
  return "pas";
}

export const PENJELASAN_KODE: Record<string, string> = {
  PAYLOAD_INVALID: "Isi event tidak sesuai format yang diharapkan server.",
  TOTAL_MISMATCH: "Total di perangkat tidak cocok dengan hitungan server.",
  PAYMENT_MISMATCH: "Jumlah pembayaran tidak sama dengan total tagihan.",
  PRODUCT_UNKNOWN: "Ada produk yang tidak dikenal server.",
  DUPLICATE_RECEIPT: "Nomor struk ini sudah dipakai transaksi lain.",
  SHIFT_NOT_FOUND: "Shift untuk event ini tidak ditemukan.",
  SHIFT_ALREADY_CLOSED: "Shift ini sudah ditutup sebelumnya.",
  DUPLICATE: "Event ini bentrok dengan data yang sudah ada.",
  INTERNAL_ERROR: "Terjadi masalah di server saat memproses event ini.",
};

export const NAMA_JENIS_EVENT: Record<string, string> = {
  "order.completed": "Transaksi selesai",
  "order.refunded": "Refund transaksi",
  "shift.opened": "Buka shift",
  "shift.closed": "Tutup shift",
  "cash.moved": "Kas masuk/keluar",
};

export function namaJenisEvent(type: string): string {
  return NAMA_JENIS_EVENT[type] ?? type;
}

/**
 * Backend menyimpan alasan sebagai "KODE: pesan". Pisahkan; bila tidak berpola, seluruhnya jadi pesan.
 */
/** "Kasir 1 (D1)"; perangkat yang sudah dihapus dari daftar tetap punya nama di riwayat, tapi bisa saja null. */
export function namaPerangkat(d: { name: string; code: string } | null | undefined): string {
  return d ? `${d.name} (${d.code})` : "Perangkat tidak dikenal";
}

/** Jumlah dari satu halaman cursor: "7" atau "100+" bila masih ada halaman berikutnya. */
export function labelJumlah(jumlah: number, adaLanjutan: boolean): string {
  return `${jumlah}${adaLanjutan ? "+" : ""}`;
}
