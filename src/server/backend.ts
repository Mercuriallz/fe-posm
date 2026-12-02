import "server-only";

/** Alamat backend NestJS. Hanya dibaca di server (tidak pernah sampai ke browser). */
export const BACKEND_URL = (process.env.BACKEND_URL ?? "http://localhost:3000").replace(/\/$/, "");

export const BACKEND_TIMEOUT_MS = 15_000;

/** Panggil backend dari server. `path` tanpa slash di depan, mis. "api/v1/auth/login". */
export function backendFetch(path: string, init: RequestInit & { token?: string } = {}) {
  const { token, headers, ...rest } = init;
  const h = new Headers(headers);
  if (token) h.set("authorization", `Bearer ${token}`);
  return fetch(`${BACKEND_URL}/${path}`, {
    ...rest,
    headers: h,
    cache: "no-store",
    signal: AbortSignal.timeout(BACKEND_TIMEOUT_MS),
  });
}
