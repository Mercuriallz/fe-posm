import { beforeEach, describe, expect, it } from "vitest";

// localStorage palsu untuk lingkungan node (persist zustand).
const mem = new Map<string, string>();
Object.defineProperty(globalThis, "localStorage", {
  value: {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => void mem.set(k, v),
    removeItem: (k: string) => void mem.delete(k),
  },
});

const { useOutletStore } = await import("./outlet-store");
const { useSessionStore, selectIsOwner, hasRole } = await import("./session-store");
const { useUiStore } = await import("./ui-store");

const me = (role: "OWNER" | "MANAGER") => ({
  user: { id: "u1", name: "Budi", email: "b@x.id", phone: null, outletRoles: [{ outletId: "o1", role }] },
  tenant: { id: "t1", name: "Kopi", businessType: "FNB" as const, subscriptionStatus: "TRIAL" as const, trialEndsAt: null },
});

describe("outlet-store", () => {
  beforeEach(() => useOutletStore.setState({ activeOutletId: null }));

  it("ensureValid memilih outlet pertama bila belum ada", () => {
    useOutletStore.getState().ensureValid(["a", "b"]);
    expect(useOutletStore.getState().activeOutletId).toBe("a");
  });
  it("mempertahankan outlet yang masih valid, mengganti yang sudah hilang", () => {
    useOutletStore.getState().setActiveOutlet("b");
    useOutletStore.getState().ensureValid(["a", "b"]);
    expect(useOutletStore.getState().activeOutletId).toBe("b");
    useOutletStore.getState().ensureValid(["a"]);
    expect(useOutletStore.getState().activeOutletId).toBe("a");
  });
  it("persist ke localStorage", () => {
    useOutletStore.getState().setActiveOutlet("zzz");
    expect(mem.get("pos-outlet-aktif")).toContain("zzz");
  });
});

describe("session-store", () => {
  it("menyimpan & menghapus sesi, selector peran", () => {
    useSessionStore.getState().setSession(me("OWNER"));
    expect(selectIsOwner(useSessionStore.getState())).toBe(true);
    useSessionStore.getState().setSession(me("MANAGER"));
    expect(selectIsOwner(useSessionStore.getState())).toBe(false);
    expect(hasRole(useSessionStore.getState().user, "MANAGER")).toBe(true);
    useSessionStore.getState().clear();
    expect(useSessionStore.getState().user).toBeNull();
  });
});

describe("ui-store", () => {
  it("toggle sidebar", () => {
    useUiStore.getState().toggleSidebar();
    expect(useUiStore.getState().sidebarOpen).toBe(true);
    useUiStore.getState().setSidebarOpen(false);
    expect(useUiStore.getState().sidebarOpen).toBe(false);
  });
});
