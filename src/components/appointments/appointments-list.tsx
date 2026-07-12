"use client";

import { CalendarX2 } from "lucide-react";

import type { AppointmentView } from "@/lib/appointments";
import { clientFullName } from "@/lib/clients";
import { formatKeyShort } from "@/lib/dates";
import { formatCurrency, formatTime } from "@/lib/utils";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StatusBadge } from "@/components/shared/status-badge";
import { StylistAvatar } from "@/components/shared/stylist-avatar";
import { EmptyState } from "@/components/shared/empty-state";

/**
 * Responsive appointment list: table on desktop, cards on mobile.
 */
export function AppointmentsList({
  views,
  onSelect,
  emptyTitle = "No appointments match",
  emptyDescription = "Try widening the filters or create a new appointment.",
}: {
  views: AppointmentView[];
  onSelect: (appointmentId: string) => void;
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  if (views.length === 0) {
    return (
      <EmptyState
        icon={CalendarX2}
        title={emptyTitle}
        description={emptyDescription}
      />
    );
  }

  return (
    <>
      {/* Desktop table */}
      <div className="bg-card hidden rounded-xl border shadow-soft md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Time</TableHead>
              <TableHead>Client</TableHead>
              <TableHead>Service</TableHead>
              <TableHead>Stylist</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Price</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {views.map(({ appointment, client, service, stylist }) => (
              <TableRow
                key={appointment.id}
                onClick={() => onSelect(appointment.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelect(appointment.id);
                  }
                }}
                tabIndex={0}
                className="cursor-pointer"
                aria-label={`View appointment for ${client ? clientFullName(client) : "client"}`}
              >
                <TableCell className="font-medium">
                  {formatKeyShort(appointment.date)}
                </TableCell>
                <TableCell>{formatTime(appointment.startMin)}</TableCell>
                <TableCell>
                  {client ? clientFullName(client) : "—"}
                  {appointment.isNewClient ? (
                    <span className="text-gold ml-1.5 text-xs font-medium">
                      New
                    </span>
                  ) : null}
                </TableCell>
                <TableCell>{service?.name ?? "—"}</TableCell>
                <TableCell>
                  {stylist ? (
                    <span className="flex items-center gap-2">
                      <StylistAvatar stylist={stylist} size="sm" />
                      {stylist.name.split(" ")[0]}
                    </span>
                  ) : (
                    "—"
                  )}
                </TableCell>
                <TableCell>
                  <StatusBadge status={appointment.status} />
                </TableCell>
                <TableCell className="text-right font-medium">
                  {appointment.price === 0
                    ? "—"
                    : formatCurrency(appointment.price)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Mobile cards */}
      <ul className="space-y-3 md:hidden">
        {views.map(({ appointment, client, service, stylist }) => (
          <li key={appointment.id}>
            <button
              type="button"
              onClick={() => onSelect(appointment.id)}
              className="bg-card focus-visible:ring-ring/50 w-full rounded-xl border p-4 text-left shadow-soft focus-visible:ring-[3px] focus-visible:outline-none"
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="font-medium">
                  {client ? clientFullName(client) : "—"}
                </p>
                <StatusBadge status={appointment.status} />
              </div>
              <p className="text-muted-foreground text-sm">
                {service?.name ?? "—"} ·{" "}
                {stylist ? stylist.name.split(" ")[0] : "—"}
              </p>
              <p className="text-muted-foreground mt-1 text-sm">
                {formatKeyShort(appointment.date)} ·{" "}
                {formatTime(appointment.startMin)} ·{" "}
                {appointment.price === 0
                  ? "Free"
                  : formatCurrency(appointment.price)}
              </p>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
