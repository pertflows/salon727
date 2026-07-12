"use client";

import { CalendarCheck2 } from "lucide-react";

import type { AppointmentView } from "@/lib/appointments";
import { clientFullName } from "@/lib/clients";
import { cn, formatTime } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/empty-state";

/** Compact chronological view of today's salon activity. */
export function TodayTimeline({
  views,
  onSelect,
  nowMin,
}: {
  views: AppointmentView[];
  onSelect: (appointmentId: string) => void;
  nowMin: number;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-serif text-lg">Today’s timeline</CardTitle>
      </CardHeader>
      <CardContent>
        {views.length === 0 ? (
          <EmptyState
            icon={CalendarCheck2}
            title="No appointments today"
            description="Enjoy the quiet — or copy a booking link and fill the book."
            className="py-8"
          />
        ) : (
          <ol className="relative space-y-1.5">
            {views.map(({ appointment, client, service, stylist }) => {
              const isPast = appointment.endMin < nowMin;
              const isNow =
                appointment.startMin <= nowMin && appointment.endMin > nowMin;
              return (
                <li key={appointment.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(appointment.id)}
                    className={cn(
                      "hover:bg-secondary/60 flex w-full flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border-l-[3px] px-3 py-2 text-left text-sm transition-colors",
                      isNow ? "bg-rose-soft/50" : "bg-transparent",
                      isPast && "opacity-60"
                    )}
                    style={{
                      borderLeftColor: stylist?.calendarColor ?? "var(--rose)",
                    }}
                  >
                    <span className="w-[74px] shrink-0 font-medium tabular-nums">
                      {formatTime(appointment.startMin)}
                    </span>
                    <span className="min-w-0 flex-1 truncate">
                      <span className="font-medium">
                        {client ? clientFullName(client) : "Client"}
                      </span>{" "}
                      <span className="text-muted-foreground">
                        · {service?.name} · {stylist?.name.split(" ")[0]}
                      </span>
                    </span>
                    <StatusBadge status={appointment.status} />
                  </button>
                </li>
              );
            })}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
