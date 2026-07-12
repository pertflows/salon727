import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";

export function MetricCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "rose",
  className,
}: {
  label: string;
  value: string;
  hint?: string;
  icon: LucideIcon;
  tone?: "rose" | "gold" | "sage" | "charcoal";
  className?: string;
}) {
  const toneClasses = {
    rose: "bg-rose-soft text-rose",
    gold: "bg-gold-soft text-gold",
    sage: "bg-sage-soft text-sage",
    charcoal: "bg-secondary text-foreground",
  }[tone];

  return (
    <Card className={cn("py-5", className)}>
      <CardContent className="flex items-start justify-between gap-3 px-5">
        <div className="min-w-0 space-y-1">
          <p className="text-muted-foreground truncate text-xs font-medium tracking-wide uppercase">
            {label}
          </p>
          <p className="font-serif text-3xl font-semibold tracking-tight">
            {value}
          </p>
          {hint ? (
            <p className="text-muted-foreground truncate text-xs">{hint}</p>
          ) : null}
        </div>
        <span
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-lg",
            toneClasses
          )}
        >
          <Icon className="size-5" aria-hidden="true" />
        </span>
      </CardContent>
    </Card>
  );
}
