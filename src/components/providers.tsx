"use client";

import { useEffect, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/sonner";
import { ApiError } from "@/lib/errors";
import { authApi, setSessionExpiredHandler } from "@/lib/api";
import { useSessionStore } from "@/stores/session-store";

function buatQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: false,
        // Error 4xx (validasi, 403, 404) tidak perlu diulang.
        retry: (n, err) => !(err instanceof ApiError && err.status < 500) && n < 1,
      },
    },
  });
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [qc] = useState(buatQueryClient);

  useEffect(() => {
    let sudah = false;
    // Sesi habis (refresh gagal): bersihkan cookie + cache, lalu ke /masuk.
    setSessionExpiredHandler(() => {
      if (sudah || window.location.pathname.startsWith("/masuk")) return;
      sudah = true;
      qc.clear();
      useSessionStore.getState().clear();
      // Sengaja navigasi penuh (reload) agar seluruh state klien bersih.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      authApi.logout().catch(() => null).finally(() => window.location.assign("/masuk"));
    });
    return () => setSessionExpiredHandler(null);
  }, [qc]);

  return (
    <QueryClientProvider client={qc}>
      {children}
      <Toaster position="top-center" richColors />
    </QueryClientProvider>
  );
}
