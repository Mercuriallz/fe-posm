import { StoreIcon } from "lucide-react";

/** Layout halaman auth: tanpa sidebar, kartu di tengah. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-muted/40 px-4 py-10">
      <div className="mb-6 flex items-center gap-2">
        <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <StoreIcon className="size-5" />
        </div>
        <span className="text-lg font-semibold">POS Merchant</span>
      </div>
      <div className="w-full max-w-md rounded-2xl border bg-card p-5 shadow-sm sm:p-8">{children}</div>
    </div>
  );
}
