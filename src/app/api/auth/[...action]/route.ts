import { NextRequest, NextResponse } from "next/server";
import { backendFetch } from "@/server/backend";
import { clearTokenCookies, COOKIE_ACCESS, COOKIE_REFRESH, setTokenCookies, type Tokens } from "@/server/session";

/**
 * Endpoint auth untuk browser: login, daftar, OTP, keluar.
 * Token dari backend TIDAK dikirim ke browser; hanya disimpan sebagai cookie httpOnly.
 */
export const dynamic = "force-dynamic";

const OTP = new Set(["otp/send", "otp/verify"]);
const MASUK = new Set(["login", "register"]);

async function POST(req: NextRequest, ctx: { params: Promise<{ action: string[] }> }) {
  const aksi = (await ctx.params).action.join("/");

  const origin = req.headers.get("origin");
  if (origin && new URL(origin).host !== req.headers.get("host")) {
    return NextResponse.json({ code: "FORBIDDEN", message: "Origin tidak diizinkan" }, { status: 403 });
  }

  try {
    if (aksi === "logout") {
      const rt = req.cookies.get(COOKIE_REFRESH)?.value;
      const at = req.cookies.get(COOKIE_ACCESS)?.value;
      if (rt) {
        // Best effort: kalau backend gagal, cookie tetap dihapus.
        await backendFetch("api/v1/auth/logout", {
          method: "POST",
          token: at,
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ refreshToken: rt }),
        }).catch(() => null);
      }
      const out = NextResponse.json({ ok: true });
      clearTokenCookies(out);
      return out;
    }

    if (!OTP.has(aksi) && !MASUK.has(aksi)) {
      return NextResponse.json({ code: "NOT_FOUND", message: "Endpoint tidak ditemukan" }, { status: 404 });
    }

    const res = await backendFetch(`api/v1/auth/${aksi}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: await req.text(),
    });
    const data = await res.json().catch(() => ({}));

    if (MASUK.has(aksi) && res.ok) {
      const out = NextResponse.json({ ok: true });
      setTokenCookies(out, data as Tokens);
      return out;
    }
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ code: "INTERNAL", message: "Backend tidak bisa dihubungi" }, { status: 502 });
  }
}

export { POST };
