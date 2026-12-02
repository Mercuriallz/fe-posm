"use client";

import { selectIsOwner, useSessionStore } from "@/stores/session-store";

/**
 * Apakah user boleh mengubah data. Di backend semua aksi tulis katalog/outlet/staf khusus OWNER,
 * jadi manajer dianggap hanya-baca. Ini kosmetik (menyembunyikan tombol); 403 tetap ditangani.
 */
export function useCanWrite(): boolean {
  return useSessionStore(selectIsOwner);
}
