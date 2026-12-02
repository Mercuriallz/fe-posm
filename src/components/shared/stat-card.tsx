import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { Skeleton } from "@/components/ui/skeleton";

export function StatCard({
  label,
  value,
  icon: Icon,
  href,
  loading,
}: {
  label: string;
  value: React.ReactNode;
  icon?: LucideIcon;
  href?: string;
  loading?: boolean;
}) {
  const body = (
    <div className="flex items-center gap-3 rounded-xl border bg-card p-4 transition-colors hover:bg-muted/40">
      {Icon && (
        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon className="size-5" />
        </div>
      )}
      <div className="min-w-0">
        <div className="text-sm text-muted-foreground">{label}</div>
        {loading ? <Skeleton className="mt-1 h-7 w-12" /> : <div className="text-2xl font-semibold">{value}</div>}
      </div>
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}
