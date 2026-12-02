/** Helper waktu per zona waktu outlet. Indonesia tidak memakai DST, jadi offset tetap. */
import type { Timezone } from "@/lib/api/types";

export const OFFSET_JAM: Record<Timezone, number> = { "Asia/Jakarta": 7, "Asia/Makassar": 8, "Asia/Jayapura": 9 };
export const LABEL_ZONA: Record<Timezone, string> = { "Asia/Jakarta": "WIB", "Asia/Makassar": "WITA", "Asia/Jayapura": "WIT" };

const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const DEFAULT_ZONA: Timezone = "Asia/Jakarta";

/** Pecah waktu menjadi komponen kalender pada zona tertentu (digeser manual, tidak bergantung ICU). */
function komponen(d: Date, tz: Timezone) {
  const g = new Date(d.getTime() + OFFSET_JAM[tz] * 3_600_000);
  return { y: g.getUTCFullYear(), m: g.getUTCMonth(), d: g.getUTCDate(), h: g.getUTCHours(), mi: g.getUTCMinutes() };
}
const dua = (n: number) => String(n).padStart(2, "0");

/** ISO -> "2 Des 2026, 18.25 WIB". Zona tidak diketahui -> WIB. Tidak valid -> "-". */
export function formatWaktu(iso: string | null | undefined, tz: Timezone = DEFAULT_ZONA): string {
  if (!iso) return "-";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "-";
  const c = komponen(dt, tz);
  return `${c.d} ${BULAN[c.m]} ${c.y}, ${dua(c.h)}.${dua(c.mi)} ${LABEL_ZONA[tz]}`;
}

/** "YYYY-MM-DD" untuk hari ini pada zona tertentu (dipakai input tanggal). */
export function tanggalHariIni(tz: Timezone = DEFAULT_ZONA, now: Date = new Date()): string {
  const c = komponen(now, tz);
  return `${c.y}-${dua(c.m + 1)}-${dua(c.d)}`;
}

const POLA_TANGGAL = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Awal hari (00:00) tanggal "YYYY-MM-DD" di zona tertentu, sebagai ISO UTC. Tidak valid -> undefined. */
export function awalHariISO(tanggal: string, tz: Timezone = DEFAULT_ZONA): string | undefined {
  const m = POLA_TANGGAL.exec(tanggal);
  if (!m) return undefined;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const utc = Date.UTC(y, mo - 1, d) - OFFSET_JAM[tz] * 3_600_000;
  const dt = new Date(utc);
  // Tolak tanggal yang tergulung (mis. 2026-02-31).
  const cek = komponen(dt, tz);
  if (cek.y !== y || cek.m !== mo - 1 || cek.d !== d) return undefined;
  return dt.toISOString();
}

/**
 * Rentang filter backend dari dua tanggal (inklusif). `to` backend bersifat eksklusif (`lt`),
 * jadi tanggal akhir diubah menjadi awal hari BERIKUTNYA.
 */
export function rentangTanggal(
  dari: string,
  sampai: string,
  tz: Timezone = DEFAULT_ZONA,
): { from?: string; to?: string } {
  const from = dari ? awalHariISO(dari, tz) : undefined;
  let to: string | undefined;
  if (sampai) {
    const awal = awalHariISO(sampai, tz);
    if (awal) to = new Date(new Date(awal).getTime() + 86_400_000).toISOString();
  }
  return { ...(from && { from }), ...(to && { to }) };
}
