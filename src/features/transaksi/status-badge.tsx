import { Badge } from "@/components/ui/badge";
import type { OrderStatus } from "@/lib/api";

export function StatusOrderBadge({ status }: { status: OrderStatus }) {
  return <Badge variant={status === "COMPLETED" ? "secondary" : "destructive"}>{status === "COMPLETED" ? "Selesai" : "Dibatalkan"}</Badge>;
}
