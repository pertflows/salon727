"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CalendarPlus,
  CheckCircle2,
  Mail,
  MessageSquareText,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";

import { useDatabase } from "@/hooks/use-salon";
import { formatKeyLong } from "@/lib/dates";
import { formatCurrency, formatDuration, formatTime } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { StylistAvatar } from "@/components/shared/stylist-avatar";

export function BookingConfirmation() {
  const db = useDatabase();
  const searchParams = useSearchParams();
  const appointmentId = searchParams.get("apt");

  if (!db) {
    return (
      <div className="mx-auto max-w-lg space-y-4">
        <Skeleton className="mx-auto size-16 rounded-full" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  const appointment = db.appointments.find((a) => a.id === appointmentId);
  const client = appointment
    ? db.clients.find((c) => c.id === appointment.clientId)
    : undefined;
  const stylist = appointment
    ? db.stylists.find((s) => s.id === appointment.stylistId)
    : undefined;
  const service = appointment
    ? db.services.find((s) => s.id === appointment.serviceId)
    : undefined;

  if (!appointment || !stylist || !service) {
    return (
      <div className="mx-auto max-w-lg py-12 text-center">
        <p className="font-serif text-2xl font-semibold">
          We couldn’t find that appointment
        </p>
        <p className="text-muted-foreground mt-2 text-sm">
          It may have been created in a different browser — demo bookings are
          stored locally on your device.
        </p>
        <Button asChild variant="rose" className="mt-6">
          <Link href="/book">Book an appointment</Link>
        </Button>
      </div>
    );
  }

  const notification = db.notifications.find(
    (n) => n.appointmentId === appointment.id && n.type === "confirmation"
  );

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <div className="space-y-3 text-center">
        <span className="bg-sage-soft text-sage mx-auto flex size-16 items-center justify-center rounded-full">
          <CheckCircle2 className="size-8" aria-hidden="true" />
        </span>
        <h1 className="font-serif text-4xl font-semibold tracking-tight">
          You’re booked!
        </h1>
        <p className="text-muted-foreground">
          {db.settings.bookingRules.confirmationMessage}
        </p>
      </div>

      <div className="bg-card rounded-xl border p-6 shadow-lifted">
        <div className="mb-5 flex items-center gap-4">
          <StylistAvatar stylist={stylist} size="lg" />
          <div>
            <p className="font-serif text-xl font-semibold">{service.name}</p>
            <p className="text-muted-foreground text-sm">
              with {stylist.name} · {stylist.title}
            </p>
          </div>
        </div>
        <dl className="space-y-3 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Date</dt>
            <dd className="font-medium">{formatKeyLong(appointment.date)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Time</dt>
            <dd className="font-medium">
              {formatTime(appointment.startMin)} –{" "}
              {formatTime(appointment.endMin)} (
              {formatDuration(appointment.durationMin)})
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Guest</dt>
            <dd className="font-medium">
              {client ? `${client.firstName} ${client.lastName}` : "—"}
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Price</dt>
            <dd className="font-medium">
              {service.priceType === "starting-at" ? "from " : ""}
              {appointment.price === 0
                ? "Free"
                : formatCurrency(appointment.price)}
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-muted-foreground">Confirmation #</dt>
            <dd>
              <Badge variant="secondary" className="font-mono">
                {appointment.id.slice(-8).toUpperCase()}
              </Badge>
            </dd>
          </div>
        </dl>

        <Separator className="my-5" />

        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              toast.info("Demo behavior", {
                description:
                  "In production this downloads an .ics calendar invite.",
              })
            }
          >
            <CalendarPlus data-icon="inline-start" />
            Add to calendar
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              toast.info("Demo behavior", {
                description:
                  "In production this opens directions to the salon.",
              })
            }
          >
            Get directions
          </Button>
        </div>
      </div>

      {/* Mock notification status */}
      <div className="bg-card rounded-xl border p-5 shadow-soft">
        <p className="text-muted-foreground mb-3 text-xs font-medium tracking-wide uppercase">
          Notifications (demo)
        </p>
        <div className="space-y-2.5 text-sm">
          <p className="flex items-center gap-2.5">
            {notification?.channel === "email" ? (
              <Mail className="text-sage size-4" aria-hidden="true" />
            ) : (
              <MessageSquareText className="text-sage size-4" aria-hidden="true" />
            )}
            <span>
              Confirmation {notification?.channel === "email" ? "email" : "text"}{" "}
              sent
              <Badge variant="sage" className="ml-2">
                Sent
              </Badge>
            </span>
          </p>
          <p className="flex items-center gap-2.5">
            <MessageSquareText
              className="text-muted-foreground size-4"
              aria-hidden="true"
            />
            <span>
              Reminder {db.settings.notifications.reminderHoursBefore}h before
              <Badge variant="gold" className="ml-2">
                Scheduled
              </Badge>
            </span>
          </p>
        </div>
        <p className="text-muted-foreground mt-3 text-xs">
          No real messages are sent in this demo.
        </p>
      </div>

      <div className="text-center">
        <Button asChild variant="ghost">
          <Link href="/book">Book another appointment</Link>
        </Button>
        <p className="text-muted-foreground mt-4 inline-flex w-full items-center justify-center gap-1.5 text-xs">
          <Sparkles className="text-rose size-3.5" aria-hidden="true" />
          Powered by Salon727
        </p>
      </div>
    </div>
  );
}
