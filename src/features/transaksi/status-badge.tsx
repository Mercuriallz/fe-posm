import { Badge } from "@/components/ui/badge";
import type { OrderStatus } from "@/lib/api";

const TAMPIL: Record<OrderStatus, { label: string; variant: "secondary" | "destructive" | "outline" }> = {
  COMPLETED: { label: "Selesai", variant: "secondary" },
  REFUNDED: { label: "Di-refund", variant: "outline" },
  VOIDED: { label: "Dibatalkan", variant: "destructive" },
};

export function StatusOrderBadge({ status }: { status: OrderStatus }) {
  const t = TAMPIL[status] ?? { label: status, variant: "outline" as const };
  return <Badge variant={t.variant}>{t.label}</Badge>;
}
