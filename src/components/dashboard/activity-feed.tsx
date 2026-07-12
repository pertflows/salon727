"use client";

import { formatDistanceToNow } from "date-fns";
import { Globe, Phone, Store, UserRound } from "lucide-react";

import type { AppointmentView } from "@/lib/appointments";
import { clientFullName } from "@/lib/clients";
import { formatKeyShort } from "@/lib/dates";
import { formatTime } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const SOURCE_ICONS = {
  online: Globe,
  phone: Phone,
  "walk-in": Store,
  staff: UserRound,
} as const;

/** Recent booking activity, newest first. */
export function ActivityFeed({ views }: { views: AppointmentView[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-serif text-lg">Booking activity</CardTitle>
      </CardHeader>
      <CardContent>
        {views.length === 0 ? (
          <p className="text-muted-foreground py-4 text-center text-sm">
            No recent bookings
          </p>
        ) : (
          <ul className="space-y-3">
            {views.map(({ appointment, client, service, stylist }) => {
              const Icon = SOURCE_ICONS[appointment.source];
              return (
                <li key={appointment.id} className="flex gap-3 text-sm">
                  <span className="bg-secondary text-muted-foreground mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full">
                    <Icon className="size-3.5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate">
                      <span className="font-medium">
                        {client ? clientFullName(client) : "A client"}
                      </span>{" "}
                      booked {service?.name ?? "a service"}
                      {stylist ? ` with ${stylist.name.split(" ")[0]}` : ""}
                    </p>
                    <p className="text-muted-foreground text-xs">
                      {formatKeyShort(appointment.date)} at{" "}
                      {formatTime(appointment.startMin)} ·{" "}
                      {formatDistanceToNow(new Date(appointment.createdAt), {
                        addSuffix: true,
                      })}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
