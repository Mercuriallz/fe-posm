export type BarisMasuk = { ingredientId: string; qty: string; unitCost: number | undefined };

/** Jumlah stok: menerima koma atau titik desimal, maks. 3 angka desimal, harus > 0. */
export function parseJumlah(text: string): number | undefined {
  const t = text.trim().replace(",", ".");
  if (!/^\d+(\.\d{1,3})?$/.test(t)) return undefined;
  const n = Number(t);
  return n > 0 ? n : undefined;
}

export const formatJumlah = (n: number) => new Intl.NumberFormat("id-ID", { maximumFractionDigits: 3 }).format(n);

/** Validasi form stok masuk; mengembalikan item siap kirim atau pesan galat. */
export function susunStokMasuk(baris: BarisMasuk[]): { items: { ingredientId: string; qty: number; unitCost: number }[] } | { galat: string } {
  if (!baris.length) return { galat: "Tambahkan minimal satu bahan." };
  const items = [];
  const dipakai = new Set<string>();
  for (const [i, b] of baris.entries()) {
    const qty = parseJumlah(b.qty);
    if (!b.ingredientId) return { galat: `Baris ${i + 1}: pilih bahan.` };
    if (qty === undefined) return { galat: `Baris ${i + 1}: isi jumlah lebih dari 0 (maks. 3 desimal).` };
    if (dipakai.has(b.ingredientId)) return { galat: `Baris ${i + 1}: bahan yang sama sudah ada, gabungkan jumlahnya.` };
    dipakai.add(b.ingredientId);
    items.push({ ingredientId: b.ingredientId, qty, unitCost: b.unitCost ?? 0 });
  }
  return { items };
}
