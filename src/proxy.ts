import { NextResponse, type NextRequest } from "next/server";

/**
 * Penjaga rute (di Next 16 `middleware.ts` diganti nama menjadi `proxy.ts`).
 * Tanpa cookie sesi -> ke /masuk. Sudah punya sesi -> halaman auth dilewati ke beranda.
 * Validasi sebenarnya tetap di backend; ini hanya mencegah halaman kosong untuk tamu.
 */
const HALAMAN_AUTH = ["/masuk", "/daftar"];

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const punyaSesi = Boolean(req.cookies.get("pos_rt")?.value);
  const halamanAuth = HALAMAN_AUTH.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  if (!punyaSesi && !halamanAuth) {
    const url = req.nextUrl.clone();
    url.pathname = "/masuk";
    url.search = pathname === "/" ? "" : `?next=${encodeURIComponent(pathname + req.nextUrl.search)}`;
    return NextResponse.redirect(url);
  }
  if (punyaSesi && halamanAuth) {
    const url = req.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  // Lewati /api (punya penjagaan sendiri), aset statis, dan ikon.
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
