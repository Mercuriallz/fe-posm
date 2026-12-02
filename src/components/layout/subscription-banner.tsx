"use client";

import { AlertTriangleIcon, InfoIcon } from "lucide-react";
import { formatTanggal } from "@/lib/format";
import { selectTenant, useSessionStore } from "@/stores/session-store";

/** Banner status langganan (dari /auth/me lewat session store). ACTIVE = tidak tampil. */
export function SubscriptionBanner() {
  const tenant = useSessionStore(selectTenant);
  if (!tenant || tenant.subscriptionStatus === "ACTIVE") return null;

  const peta = {
    TRIAL: { warn: false, text: `Kamu lagi di masa percobaan gratis${tenant.trialEndsAt ? ` sampai ${formatTanggal(tenant.trialEndsAt)}` : ""}.` },
    GRACE: { warn: true, text: "Langgananmu sudah lewat jatuh tempo. Segera perpanjang supaya kasir tetap bisa dipakai." },
    LOCKED: { warn: true, text: "Langgananmu terkunci. Perpanjang untuk membuka kembali semua fitur." },
  } as const;
  const info = peta[tenant.subscriptionStatus];
  const Icon = info.warn ? AlertTriangleIcon : InfoIcon;

  return (
    <div
      role="status"
      className={`flex items-center gap-2 px-4 py-2 text-sm ${info.warn ? "bg-amber-100 text-amber-900" : "bg-primary/10 text-primary"}`}
    >
      <Icon className="size-4 shrink-0" />
      <span>{info.text}</span>
    </div>
  );
}
