import { create } from "zustand";
import type { Me, Role } from "@/lib/api/types";

/**
 * Info sesi ringan (hasil /auth/me) untuk UI: sapaan, peran, banner langganan.
 * Sumber kebenaran tetap query ["me"] di TanStack Query; store ini hanya cermin
 * supaya komponen non-query (sidebar, banner) mudah membacanya.
 */
type SessionState = {
  user: Me["user"] | null;
  tenant: Me["tenant"] | null;
  setSession: (me: Me) => void;
  clear: () => void;
};

export const useSessionStore = create<SessionState>()((set) => ({
  user: null,
  tenant: null,
  setSession: (me) => set({ user: me.user, tenant: me.tenant }),
  clear: () => set({ user: null, tenant: null }),
}));

/** Selector (jangan subscribe seluruh store). */
export const selectUser = (s: SessionState) => s.user;
export const selectTenant = (s: SessionState) => s.tenant;
export const selectSubscriptionStatus = (s: SessionState) => s.tenant?.subscriptionStatus ?? null;

export function hasRole(user: Me["user"] | null, role: Role): boolean {
  return Boolean(user?.outletRoles.some((r) => r.role === role));
}
/** OWNER boleh semua. Hanya kosmetik: backend yang memutuskan. */
export const selectIsOwner = (s: SessionState) => hasRole(s.user, "OWNER");
/**
 * Id outlet yang boleh dilihat user; kosong = tidak dibatasi.
 * Mengembalikan array baru tiap panggilan: WAJIB dibungkus `useShallow` saat dipakai di komponen
 * (Zustand v5), kalau tidak React loop tak hingga ("getSnapshot should be cached").
 */
export const selectAssignedOutletIds = (s: SessionState): string[] =>
  s.user ? s.user.outletRoles.map((r) => r.outletId) : [];
