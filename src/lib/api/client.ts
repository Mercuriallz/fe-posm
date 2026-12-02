import createClient from "openapi-fetch";
import { ApiError } from "@/lib/errors";
import type { paths } from "./schema";

/**
 * Klien bertipe (dari openapi.json via `npm run api:gen`). Semua request lewat proxy Next
 * (/api/proxy/...) yang menempelkan token dari cookie httpOnly.
 */
export const client = createClient<paths>({ baseUrl: "/api/proxy" });

/** Dipanggil saat sesi benar-benar habis (401 setelah refresh gagal). */
let onSessionExpired: (() => void) | null = null;
export function setSessionExpiredHandler(fn: (() => void) | null) {
  onSessionExpired = fn;
}

type Hasil = { data?: unknown; error?: unknown; response: Response };

/**
 * Ubah hasil openapi-fetch jadi data atau lempar ApiError dengan code stabil backend.
 * Satu tempat untuk menangani 401 (sesi habis) dan error jaringan.
 */
export async function unwrap<T>(promise: Promise<Hasil>): Promise<T> {
  const { data, error, response } = await promise;
  if (response.ok) return (data ?? null) as T;

  const e = (error ?? {}) as { code?: string; message?: string; details?: unknown };
  if (response.status === 401) onSessionExpired?.();
  throw new ApiError(
    response.status,
    e.code ?? (response.status === 401 ? "UNAUTHORIZED" : response.status === 403 ? "FORBIDDEN" : "INTERNAL"),
    e.message ?? response.statusText,
    e.details,
  );
}
