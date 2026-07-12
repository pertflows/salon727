import { Badge } from "@/components/ui/badge";
import type { AppointmentStatus } from "@/types";
import { STATUS_LABELS } from "@/types";

const VARIANTS: Record<
  AppointmentStatus,
  "rose" | "gold" | "sage" | "muted" | "destructive" | "secondary"
> = {
  requested: "gold",
  confirmed: "sage",
  "checked-in": "rose",
  "in-service": "rose",
  completed: "secondary",
  cancelled: "muted",
  "no-show": "destructive",
};

export function StatusBadge({ status }: { status: AppointmentStatus }) {
  return <Badge variant={VARIANTS[status]}>{STATUS_LABELS[status]}</Badge>;
}
