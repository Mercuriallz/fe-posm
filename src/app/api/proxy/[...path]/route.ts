import { NextRequest, NextResponse } from "next/server";
import { backendFetch } from "@/server/backend";
import {
  clearTokenCookies,
  COOKIE_ACCESS,
  COOKIE_REFRESH,
  refreshTokens,
  setTokenCookies,
  type Tokens,
} from "@/server/session";

/**
 * Proxy browser -> backend. Menempelkan Authorization dari cookie httpOnly dan refresh
 * otomatis saat access token habis / ditolak (401), dengan refresh diserialisasi per sesi.
 */
export const dynamic = "force-dynamic";

function json(status: number, code: string, message: string) {
  return NextResponse.json({ code, message }, { status });
}

async function handle(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  const rel = path.join("/");

  // Hanya API bisnis; endpoint auth dilayani /api/auth (kecuali /auth/me).
  const boleh = rel.startsWith("api/v1/") && !rel.includes("..") && (!rel.startsWith("api/v1/auth/") || rel === "api/v1/auth/me");
  if (!boleh) return json(404, "NOT_FOUND", "Endpoint tidak ditemukan");

  // Pertahanan tambahan CSRF: tolak request tulis lintas-origin.
  const origin = req.headers.get("origin");
  if (origin && req.method !== "GET" && req.method !== "HEAD" && new URL(origin).host !== req.headers.get("host")) {
    return json(403, "FORBIDDEN", "Origin tidak diizinkan");
  }

  const at = req.cookies.get(COOKIE_ACCESS)?.value;
  const rt = req.cookies.get(COOKIE_REFRESH)?.value;
  if (!at && !rt) return json(401, "UNAUTHORIZED", "Belum masuk");

  const body = req.method === "GET" || req.method === "HEAD" ? undefined : await req.arrayBuffer();
  const contentType = req.headers.get("content-type");
  const kirim = (token: string) =>
    backendFetch(`${rel}${req.nextUrl.search}`, {
      method: req.method,
      token,
      body,
      headers: contentType ? { "content-type": contentType } : undefined,
    });

  let baru: Tokens | null = null;
  try {
    let token = at;
    if (!token) {
      // Access token sudah kedaluwarsa (cookie hilang): refresh dulu sebelum kirim.
      baru = rt ? await refreshTokens(rt) : null;
      if (!baru) return gagalSesi();
      token = baru.accessToken;
    }

    let res = await kirim(token);
    if (res.status === 401 && rt && !baru) {
      baru = await refreshTokens(rt);
      if (!baru) return gagalSesi();
      res = await kirim(baru.accessToken);
    }

    const out = new NextResponse(res.status === 204 ? null : res.body, {
      status: res.status,
      headers: { "content-type": res.headers.get("content-type") ?? "application/json" },
    });
    if (baru) setTokenCookies(out, baru);
    return out;
  } catch {
    return json(502, "INTERNAL", "Backend tidak bisa dihubungi");
  }
}

function gagalSesi() {
  const res = json(401, "UNAUTHORIZED", "Sesi habis");
  clearTokenCookies(res);
  return res;
}

export { handle as GET, handle as POST, handle as PUT, handle as PATCH, handle as DELETE };
