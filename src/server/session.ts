import "server-only";
import type { NextResponse } from "next/server";
import { backendFetch } from "./backend";

/** Nama cookie sesi (httpOnly). Token tidak pernah disimpan di localStorage/JS. */
export const COOKIE_ACCESS = "pos_at";
export const COOKIE_REFRESH = "pos_rt";

const REFRESH_MAX_AGE = 60 * 60 * 24 * 30; // samakan dengan REFRESH_TTL_DAYS backend (30 hari)

export type Tokens = { accessToken: string; refreshToken: string; expiresIn: number };

const baseCookie = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

/** Tempel token baru ke respons sebagai cookie httpOnly. */
export function setTokenCookies(res: NextResponse, t: Tokens) {
  // Access token dibuat kedaluwarsa sedikit lebih cepat dari JWT-nya.
  res.cookies.set(COOKIE_ACCESS, t.accessToken, { ...baseCookie, maxAge: Math.max(t.expiresIn - 10, 1) });
  res.cookies.set(COOKIE_REFRESH, t.refreshToken, { ...baseCookie, maxAge: REFRESH_MAX_AGE });
}

export function clearTokenCookies(res: NextResponse) {
  res.cookies.set(COOKIE_ACCESS, "", { ...baseCookie, maxAge: 0 });
  res.cookies.set(COOKIE_REFRESH, "", { ...baseCookie, maxAge: 0 });
}

/**
 * Refresh token di backend DIROTASI sekali pakai: memakai token lama dua kali dianggap
 * pencurian dan seluruh sesi dicabut. Jadi:
 *  1. refresh yang sedang berjalan untuk token yang sama dipakai bersama (inflight);
 *  2. hasilnya diingat ~30 detik, supaya request lain yang masih membawa cookie lama
 *     (belum menerima Set-Cookie baru) tidak memicu refresh kedua.
 * Catatan: ini state in-memory per proses Next. Jika dideploy multi-instance, ganti dengan
 * kunci terdistribusi (mis. Redis) atau sticky session.
 */
const RECENT_TTL_MS = 30_000;
type Store = {
  inflight: Map<string, Promise<Tokens | null>>;
  recent: Map<string, { tokens: Tokens | null; at: number }>;
};
const g = globalThis as unknown as { __posRefresh?: Store };
const store: Store = (g.__posRefresh ??= { inflight: new Map(), recent: new Map() });

export function refreshTokens(refreshToken: string): Promise<Tokens | null> {
  const now = Date.now();
  for (const [k, v] of store.recent) if (now - v.at > RECENT_TTL_MS) store.recent.delete(k);

  const done = store.recent.get(refreshToken);
  if (done) return Promise.resolve(done.tokens);
  const running = store.inflight.get(refreshToken);
  if (running) return running;

  const p = (async () => {
    const res = await backendFetch("api/v1/auth/refresh", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });
    // Backend menolak token (401/4xx) -> sesi memang sudah tidak valid. Error 5xx dilempar
    // supaya tidak di-cache sebagai "gagal".
    if (res.status >= 500) throw new Error(`refresh gagal: ${res.status}`);
    const tokens = res.ok ? ((await res.json()) as Tokens) : null;
    store.recent.set(refreshToken, { tokens, at: Date.now() });
    return tokens;
  })().finally(() => store.inflight.delete(refreshToken));

  store.inflight.set(refreshToken, p);
  return p;
}
