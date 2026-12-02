"use client";

import { useCallback, useState } from "react";

/**
 * Paginasi cursor server-side. Backend hanya menyediakan `nextCursor`, jadi halaman
 * sebelumnya diingat sebagai tumpukan cursor.
 */
export function useCursorPagination() {
  // stack[i] = cursor untuk halaman ke-i (halaman 0 = undefined)
  const [stack, setStack] = useState<(string | undefined)[]>([undefined]);
  const page = stack.length - 1;
  const cursor = stack[page];

  const next = useCallback((nextCursor: string) => setStack((s) => [...s, nextCursor]), []);
  const prev = useCallback(() => setStack((s) => (s.length > 1 ? s.slice(0, -1) : s)), []);
  const reset = useCallback(() => setStack([undefined]), []);

  return { page, cursor, next, prev, reset, hasPrev: page > 0 };
}
