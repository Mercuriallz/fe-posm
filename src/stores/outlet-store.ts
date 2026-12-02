import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

/** Outlet aktif. Disimpan ke localStorage (hanya id outlet, bukan data sensitif/token). */
type OutletState = {
  activeOutletId: string | null;
  setActiveOutlet: (id: string | null) => void;
  /** Pastikan outlet aktif valid terhadap daftar outlet; kalau tidak, pakai yang pertama. */
  ensureValid: (outletIds: string[]) => void;
};

export const useOutletStore = create<OutletState>()(
  persist(
    (set, get) => ({
      activeOutletId: null,
      setActiveOutlet: (id) => set({ activeOutletId: id }),
      ensureValid: (ids) => {
        const cur = get().activeOutletId;
        if (ids.length === 0) {
          if (cur !== null) set({ activeOutletId: null });
        } else if (!cur || !ids.includes(cur)) {
          set({ activeOutletId: ids[0] });
        }
      },
    }),
    {
      name: "pos-outlet-aktif",
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ activeOutletId: s.activeOutletId }),
    },
  ),
);

export const selectActiveOutletId = (s: OutletState) => s.activeOutletId;
