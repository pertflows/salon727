"use client";

import * as React from "react";
import {
  CalendarClock,
  Mail,
  MessageSquareText,
  PackageMinus,
  Phone,
  StickyNote,
} from "lucide-react";
import { toast } from "sonner";

import type { AppointmentStatus } from "@/types";
import { STATUS_LABELS } from "@/types";
import { joinAppointment, lifecycleActions } from "@/lib/appointments";
import { getPlannedDeductions } from "@/lib/inventory";
import { clientFullName } from "@/lib/clients";
import { formatKeyLong } from "@/lib/dates";
import { formatCurrency, formatDuration, formatTime } from "@/lib/utils";
import { useDatabase, useDataProvider } from "@/hooks/use-salon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { StatusBadge } from "@/components/shared/status-badge";
import { StylistAvatar } from "@/components/shared/stylist-avatar";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { AppointmentFormDialog } from "@/components/appointments/appointment-form-dialog";
import { format } from "date-fns";

/**
 * Appointment detail drawer with the full lifecycle controls:
 * confirm → check in → start service → complete (with inventory preview),
 * plus reschedule, cancel, no-show, and internal notes.
 */
export function AppointmentDrawer({
  appointmentId,
  onOpenChange,
}: {
  appointmentId: string | null;
  onOpenChange: (open: boolean) => void;
}) {
  const db = useDatabase();
  const provider = useDataProvider();

  const [notesDraft, setNotesDraft] = React.useState<string | null>(null);
  const [confirmAction, setConfirmAction] =
    React.useState<AppointmentStatus | null>(null);
  const [completeOpen, setCompleteOpen] = React.useState(false);
  const [rescheduleOpen, setRescheduleOpen] = React.useState(false);

  const appointment = db?.appointments.find((a) => a.id === appointmentId);
  const view = db && appointment ? joinAppointment(db, appointment) : null;

  const applyStatus = async (status: AppointmentStatus) => {
    if (!appointment) return;
    await provider.setAppointmentStatus(appointment.id, status);
    toast.success(`Marked as ${STATUS_LABELS[status]}`);
  };

  const deductions =
    db && appointment ? getPlannedDeductions(db, appointment) : [];

  return (
    <>
      <Sheet open={!!appointmentId} onOpenChange={onOpenChange}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-md">
          {view && appointment ? (
            <>
              <SheetHeader className="pb-0">
                <SheetTitle className="font-serif text-xl">
                  {view.service?.name ?? "Appointment"}
                </SheetTitle>
                <SheetDescription className="flex items-center gap-2">
                  <StatusBadge status={appointment.status} />
                  <span>
                    {appointment.source === "online"
                      ? "Booked online"
                      : appointment.source === "walk-in"
                        ? "Walk-in"
                        : appointment.source === "phone"
                          ? "Booked by phone"
                          : "Booked by staff"}
                  </span>
                </SheetDescription>
              </SheetHeader>

              <div className="space-y-5 px-4 pb-6">
                {/* When & who */}
                <div className="bg-secondary/50 space-y-2 rounded-lg p-4 text-sm">
                  <p className="flex items-center gap-2 font-medium">
                    <CalendarClock className="text-rose size-4" aria-hidden="true" />
                    {formatKeyLong(appointment.date)}
                  </p>
                  <p className="text-muted-foreground">
                    {formatTime(appointment.startMin)} –{" "}
                    {formatTime(appointment.endMin)} ·{" "}
                    {formatDuration(appointment.durationMin)}
                    {appointment.bufferMin > 0
                      ? ` + ${appointment.bufferMin}m cleanup`
                      : ""}
                  </p>
                  <p className="font-medium">
                    {appointment.price === 0
                      ? "Complimentary"
                      : formatCurrency(appointment.price)}
                  </p>
                </div>

                {view.stylist ? (
                  <div className="flex items-center gap-3">
                    <StylistAvatar stylist={view.stylist} size="md" />
                    <div>
                      <p className="text-sm font-medium">{view.stylist.name}</p>
                      <p className="text-muted-foreground text-xs">
                        {view.stylist.title}
                      </p>
                    </div>
                  </div>
                ) : null}

                <Separator />

                {/* Client */}
                {view.client ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="font-medium">
                        {clientFullName(view.client)}
                      </p>
                      <div className="flex gap-1.5">
                        {appointment.isNewClient ? (
                          <Badge variant="gold">New client</Badge>
                        ) : (
                          <Badge variant="secondary">Returning</Badge>
                        )}
                        {view.client.tags.includes("VIP") ? (
                          <Badge variant="rose">VIP</Badge>
                        ) : null}
                      </div>
                    </div>
                    <p className="text-muted-foreground flex items-center gap-2 text-sm">
                      <Mail className="size-3.5" aria-hidden="true" />
                      {view.client.email}
                    </p>
                    <p className="text-muted-foreground flex items-center gap-2 text-sm">
                      <Phone className="size-3.5" aria-hidden="true" />
                      {view.client.phone}
                    </p>
                    {view.client.allergies ? (
                      <p className="text-destructive bg-destructive/5 rounded-md px-3 py-2 text-xs">
                        ⚠ {view.client.allergies}
                      </p>
                    ) : null}
                  </div>
                ) : null}

                {appointment.notes ? (
                  <div className="space-y-1">
                    <p className="text-muted-foreground flex items-center gap-1.5 text-xs font-medium tracking-wide uppercase">
                      <MessageSquareText className="size-3.5" aria-hidden="true" />
                      Client notes
                    </p>
                    <p className="text-sm">{appointment.notes}</p>
                  </div>
                ) : null}

                {/* Staff notes */}
                <div className="space-y-2">
                  <p className="text-muted-foreground flex items-center gap-1.5 text-xs font-medium tracking-wide uppercase">
                    <StickyNote className="size-3.5" aria-hidden="true" />
                    Internal notes (staff only)
                  </p>
                  <Textarea
                    rows={3}
                    value={notesDraft ?? appointment.staffNotes ?? ""}
                    onChange={(e) => setNotesDraft(e.target.value)}
                    placeholder="Color formula, preferences, follow-ups…"
                  />
                  {notesDraft !== null &&
                  notesDraft !== (appointment.staffNotes ?? "") ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={async () => {
                        await provider.updateAppointment(appointment.id, {
                          staffNotes: notesDraft,
                        });
                        setNotesDraft(null);
                        toast.success("Notes saved");
                      }}
                    >
                      Save notes
                    </Button>
                  ) : null}
                </div>

                <Separator />

                {/* Lifecycle actions */}
                <div className="space-y-2">
                  <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                    Actions
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {lifecycleActions(appointment.status).map((action) => (
                      <Button
                        key={action.status}
                        size="sm"
                        variant={
                          action.status === "cancelled" ||
                          action.status === "no-show"
                            ? "outline"
                            : action.status === "completed"
                              ? "rose"
                              : "default"
                        }
                        onClick={() => {
                          if (action.status === "completed") {
                            setCompleteOpen(true);
                          } else if (action.confirm) {
                            setConfirmAction(action.status);
                          } else {
                            void applyStatus(action.status);
                          }
                        }}
                      >
                        {action.label}
                      </Button>
                    ))}
                    {["requested", "confirmed", "checked-in"].includes(
                      appointment.status
                    ) ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => setRescheduleOpen(true)}
                      >
                        Reschedule
                      </Button>
                    ) : null}
                  </div>
                  {appointment.status === "completed" ? (
                    <p className="text-muted-foreground text-xs">
                      Completed{" "}
                      {appointment.completedAt
                        ? format(new Date(appointment.completedAt), "MMM d, h:mm a")
                        : ""}{" "}
                      · inventory {appointment.inventoryDeducted ? "deducted" : "not deducted"}
                    </p>
                  ) : null}
                </div>

                {/* History */}
                <div className="space-y-2">
                  <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                    History
                  </p>
                  <ol className="space-y-1.5 text-xs">
                    {appointment.statusHistory.map((entry, index) => (
                      <li
                        key={index}
                        className="text-muted-foreground flex justify-between gap-3"
                      >
                        <span>{STATUS_LABELS[entry.status]}</span>
                        <span>
                          {format(new Date(entry.at), "MMM d, h:mm a")}
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            </>
          ) : (
            <SheetHeader>
              <SheetTitle>Appointment</SheetTitle>
              <SheetDescription>Not found.</SheetDescription>
            </SheetHeader>
          )}
        </SheetContent>
      </Sheet>

      {/* Cancel / no-show confirmation */}
      <ConfirmDialog
        open={confirmAction !== null}
        onOpenChange={(open) => !open && setConfirmAction(null)}
        title={
          confirmAction === "no-show"
            ? "Mark as no-show?"
            : "Cancel this appointment?"
        }
        description={
          confirmAction === "no-show"
            ? "This is recorded on the client's profile and frees the time slot."
            : "The client will receive a mock cancellation notice and the slot reopens for booking."
        }
        confirmLabel={
          confirmAction === "no-show" ? "Mark no-show" : "Cancel appointment"
        }
        cancelLabel="Keep appointment"
        destructive
        onConfirm={() => {
          if (confirmAction) void applyStatus(confirmAction);
        }}
      />

      {/* Complete + inventory deduction preview */}
      <Dialog open={completeOpen} onOpenChange={setCompleteOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Complete appointment</DialogTitle>
            <DialogDescription>
              {deductions.length > 0 && !appointment?.inventoryDeducted
                ? "Completing this service will deduct the following from inventory:"
                : appointment?.inventoryDeducted
                  ? "Inventory was already deducted for this appointment — it will not be deducted again."
                  : "This service has no inventory usage mapped."}
            </DialogDescription>
          </DialogHeader>
          {deductions.length > 0 && !appointment?.inventoryDeducted ? (
            <ul className="space-y-2 text-sm">
              {deductions.map(({ item, quantity }) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-md border px-3 py-2"
                >
                  <span className="flex items-center gap-2">
                    <PackageMinus
                      className="text-muted-foreground size-4"
                      aria-hidden="true"
                    />
                    {item.name}
                  </span>
                  <span className="text-muted-foreground">
                    −{quantity} {item.unit}
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => setCompleteOpen(false)}>
              Not yet
            </Button>
            <Button
              variant="rose"
              onClick={async () => {
                setCompleteOpen(false);
                await applyStatus("completed");
              }}
            >
              Complete appointment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reschedule */}
      {appointment ? (
        <AppointmentFormDialog
          open={rescheduleOpen}
          onOpenChange={setRescheduleOpen}
          reschedule={appointment}
        />
      ) : null}
    </>
  );
}
