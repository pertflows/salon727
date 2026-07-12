"use client";

import * as React from "react";
import { toast } from "sonner";
import { z } from "zod";

import type { Appointment, DateKey } from "@/types";
import { getEffectiveService } from "@/lib/availability";
import { clientFullName } from "@/lib/clients";
import { useDatabase, useDataProvider } from "@/hooks/use-salon";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { SlotPicker, type SelectedSlot } from "@/components/booking/slot-picker";

const newClientSchema = z.object({
  firstName: z.string().trim().min(1, "First name required"),
  lastName: z.string().trim().min(1, "Last name required"),
  email: z.email("Valid email required"),
  phone: z.string().refine((v) => v.replace(/\D/g, "").length >= 10, {
    message: "Valid phone required",
  }),
});

export interface AppointmentFormPrefill {
  date?: DateKey;
  startMin?: number;
  stylistId?: string;
  clientId?: string;
}

/**
 * Staff-side appointment dialog. Handles both creating a new appointment
 * and rescheduling an existing one — always through the availability engine
 * so staff cannot double-book by accident.
 */
export function AppointmentFormDialog({
  open,
  onOpenChange,
  reschedule,
  prefill,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** When set, the dialog reschedules this appointment instead of creating. */
  reschedule?: Appointment;
  prefill?: AppointmentFormPrefill;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open ? (
        <AppointmentFormDialogBody
          onOpenChange={onOpenChange}
          reschedule={reschedule}
          prefill={prefill}
        />
      ) : null}
    </Dialog>
  );
}

/** Mounted fresh each open so state initializers reset the form. */
function AppointmentFormDialogBody({
  onOpenChange,
  reschedule,
  prefill,
}: {
  onOpenChange: (open: boolean) => void;
  reschedule?: Appointment;
  prefill?: AppointmentFormPrefill;
}) {
  const db = useDatabase();
  const provider = useDataProvider();

  const [serviceId, setServiceId] = React.useState<string>(
    reschedule?.serviceId ?? ""
  );
  const [stylistId, setStylistId] = React.useState<string>(
    reschedule?.stylistId ?? prefill?.stylistId ?? ""
  );
  const [slot, setSlot] = React.useState<SelectedSlot | null>(() =>
    !reschedule &&
    prefill?.date &&
    prefill.startMin !== undefined &&
    prefill.stylistId
      ? {
          date: prefill.date,
          startMin: prefill.startMin,
          stylistIds: [prefill.stylistId],
        }
      : null
  );
  const [clientMode, setClientMode] = React.useState<"existing" | "new">(
    "existing"
  );
  const [clientId, setClientId] = React.useState<string>(
    prefill?.clientId ?? ""
  );
  const [newClient, setNewClient] = React.useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
  });
  const [newClientError, setNewClientError] = React.useState<string | null>(null);
  const [staffNotes, setStaffNotes] = React.useState("");
  const [source, setSource] = React.useState<Appointment["source"]>("staff");
  const [submitting, setSubmitting] = React.useState(false);

  if (!db) return null;

  const service = db.services.find((s) => s.id === serviceId);
  const offeringStylists = service
    ? db.stylists.filter((st) => getEffectiveService(st, service).offered)
    : [];
  const stylist = offeringStylists.find((s) => s.id === stylistId);
  const candidateStylists = stylist ? [stylist] : offeringStylists;

  const canSubmit =
    !!service &&
    !!slot &&
    (reschedule ||
      (clientMode === "existing"
        ? clientId !== ""
        : newClient.firstName !== "" || newClient.lastName !== ""));

  const resolveStylistId = (): string | null => {
    if (stylistId) return stylistId;
    return slot?.stylistIds[0] ?? null;
  };

  const handleSubmit = async () => {
    if (!service || !slot) return;
    const resolvedStylistId = resolveStylistId();
    if (!resolvedStylistId) return;

    if (!reschedule && clientMode === "new") {
      const parsed = newClientSchema.safeParse(newClient);
      if (!parsed.success) {
        setNewClientError(
          parsed.error.issues[0]?.message ?? "Check the client details"
        );
        return;
      }
    }
    setNewClientError(null);
    setSubmitting(true);

    try {
      if (reschedule) {
        await provider.rescheduleAppointment({
          appointmentId: reschedule.id,
          date: slot.date,
          startMin: slot.startMin,
          stylistId: resolvedStylistId,
        });
        toast.success("Appointment rescheduled", {
          description: "The calendar and client record are up to date.",
        });
      } else {
        await provider.createAppointment({
          stylistId: resolvedStylistId,
          serviceId: service.id,
          date: slot.date,
          startMin: slot.startMin,
          source,
          staffNotes: staffNotes || undefined,
          client:
            clientMode === "existing"
              ? { kind: "existing", clientId }
              : {
                  kind: "details",
                  ...newClient,
                  isNewClient: true,
                  communicationPreference: "any",
                },
        });
        toast.success("Appointment created", {
          description: "A mock confirmation was logged for the client.",
        });
      }
      onOpenChange(false);
    } catch {
      toast.error("Could not save the appointment.");
      setSubmitting(false);
    }
  };

  return (
    <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {reschedule ? "Reschedule appointment" : "New appointment"}
          </DialogTitle>
          <DialogDescription>
            {reschedule
              ? "Pick a new time — only conflict-free openings are shown."
              : "Book on behalf of a client. Only real openings are offered."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          {!reschedule ? (
            <div className="space-y-3">
              <Label>Client</Label>
              <Tabs
                value={clientMode}
                onValueChange={(v) => setClientMode(v as "existing" | "new")}
              >
                <TabsList className="w-full">
                  <TabsTrigger value="existing">Existing client</TabsTrigger>
                  <TabsTrigger value="new">New client</TabsTrigger>
                </TabsList>
              </Tabs>
              {clientMode === "existing" ? (
                <Select value={clientId} onValueChange={setClientId}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Choose a client" />
                  </SelectTrigger>
                  <SelectContent>
                    {[...db.clients]
                      .sort((a, b) =>
                        clientFullName(a).localeCompare(clientFullName(b))
                      )
                      .map((client) => (
                        <SelectItem key={client.id} value={client.id}>
                          {clientFullName(client)}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    placeholder="First name"
                    aria-label="First name"
                    value={newClient.firstName}
                    onChange={(e) =>
                      setNewClient((c) => ({ ...c, firstName: e.target.value }))
                    }
                  />
                  <Input
                    placeholder="Last name"
                    aria-label="Last name"
                    value={newClient.lastName}
                    onChange={(e) =>
                      setNewClient((c) => ({ ...c, lastName: e.target.value }))
                    }
                  />
                  <Input
                    placeholder="Email"
                    aria-label="Email"
                    type="email"
                    value={newClient.email}
                    onChange={(e) =>
                      setNewClient((c) => ({ ...c, email: e.target.value }))
                    }
                  />
                  <Input
                    placeholder="Phone"
                    aria-label="Phone"
                    type="tel"
                    value={newClient.phone}
                    onChange={(e) =>
                      setNewClient((c) => ({ ...c, phone: e.target.value }))
                    }
                  />
                  {newClientError ? (
                    <p className="text-destructive col-span-full text-sm">
                      {newClientError}
                    </p>
                  ) : null}
                </div>
              )}
            </div>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="apt-service">Service</Label>
              <Select
                value={serviceId}
                onValueChange={(v) => {
                  setServiceId(v);
                  setSlot(null);
                  const nextService = db.services.find((s) => s.id === v);
                  if (
                    stylistId &&
                    nextService &&
                    !nextService.assignedStylistIds.includes(stylistId)
                  ) {
                    setStylistId("");
                  }
                }}
              >
                <SelectTrigger id="apt-service" className="w-full">
                  <SelectValue placeholder="Choose a service" />
                </SelectTrigger>
                <SelectContent>
                  {db.services
                    .filter((s) => s.active)
                    .map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="apt-stylist">Stylist</Label>
              <Select
                value={stylistId || "any"}
                onValueChange={(v) => {
                  setStylistId(v === "any" ? "" : v);
                  setSlot(null);
                }}
                disabled={!service}
              >
                <SelectTrigger id="apt-stylist" className="w-full">
                  <SelectValue placeholder="Any available stylist" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="any">Any available stylist</SelectItem>
                  {offeringStylists.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {service ? (
            <div className="space-y-2">
              <Label>Date & time</Label>
              <SlotPicker
                db={db}
                service={service}
                stylists={candidateStylists}
                value={slot}
                onSelect={setSlot}
                excludeAppointmentId={reschedule?.id}
              />
            </div>
          ) : null}

          {!reschedule ? (
            <div className="grid gap-3 sm:grid-cols-[1fr_180px]">
              <div className="space-y-2">
                <Label htmlFor="apt-notes">Internal notes (staff only)</Label>
                <Textarea
                  id="apt-notes"
                  rows={2}
                  value={staffNotes}
                  onChange={(e) => setStaffNotes(e.target.value)}
                  placeholder="Formula, deposit taken, etc."
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="apt-source">Source</Label>
                <Select
                  value={source}
                  onValueChange={(v) => setSource(v as Appointment["source"])}
                >
                  <SelectTrigger id="apt-source" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="staff">Staff / front desk</SelectItem>
                    <SelectItem value="phone">Phone</SelectItem>
                    <SelectItem value="walk-in">Walk-in</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          ) : null}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            variant="rose"
            disabled={!canSubmit || submitting}
            onClick={handleSubmit}
          >
            {reschedule ? "Reschedule" : "Create appointment"}
          </Button>
        </DialogFooter>
    </DialogContent>
  );
}
