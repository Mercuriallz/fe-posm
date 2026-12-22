import { formatRupiah } from "@/lib/format";
import { nilaiMaks } from "@/lib/laporan";

export type Batang = { key: string; label: string; net: number; orders: number };

/**
 * Grafik batang ringan (CSS, tanpa pustaka grafik). Tiap batang punya `title` dan aria-label dengan
 * nilainya, supaya bisa dibaca pembaca layar dan tooltip bawaan browser.
 */
export function BarChart({ data, tinggi = 160, labelSetiap = 1 }: { data: Batang[]; tinggi?: number; labelSetiap?: number }) {
  const maks = nilaiMaks(data);
  return (
    <div role="img" aria-label="Grafik penjualan bersih" className="flex items-end gap-1" style={{ height: tinggi + 20 }}>
      {data.map((b, i) => {
        const h = b.net > 0 ? Math.max(3, Math.round((b.net / maks) * tinggi)) : 0;
        return (
          <div key={b.key} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-1" title={`${b.label}: ${formatRupiah(b.net)} (${b.orders} transaksi)`}>
            <div className="w-full rounded-t bg-primary/80" style={{ height: h }} />
            <span className="h-4 w-full truncate text-center text-[10px] text-muted-foreground">{i % labelSetiap === 0 ? b.label : ""}</span>
          </div>
        );
      })}
    </div>
  );
}
