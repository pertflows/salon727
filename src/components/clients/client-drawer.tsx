"use client";

import * as React from "react";
import { Crown, Mail, Phone, Plus } from "lucide-react";
import { toast } from "sonner";

import type { Client } from "@/types";
import { getClientStats, clientFullName } from "@/lib/clients";
import { joinAppointment, sortByStart } from "@/lib/appointments";
import { formatKeyShort } from "@/lib/dates";
import { formatCurrency, formatTime, initials } from "@/lib/utils";
import { useDatabase, useDataProvider } from "@/hooks/use-salon";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { StatusBadge } from "@/components/shared/status-badge";
import { ClientFormDialog } from "@/components/clients/client-form-dialog";
import { AppointmentFormDialog } from "@/components/appointments/appointment-form-dialog";

/** Client profile drawer: stats, history, tags, notes, and actions. */
export function ClientDrawer({
  clientId,
  onOpenChange,
}: {
  clientId: string | null;
  onOpenChange: (open: boolean) => void;
}) {
  const db = useDatabase();
  const provider = useDataProvider();

  const [editOpen, setEditOpen] = React.useState(false);
  const [bookOpen, setBookOpen] = React.useState(false);
  const [tagDraft, setTagDraft] = React.useState("");

  const client = db?.clients.find((c) => c.id === clientId);
  const stats = db && client ? getClientStats(client, db.appointments) : null;
  const history =
    db && client
      ? db.appointments
          .filter((a) => a.clientId === client.id)
          .sort((a, b) => sortByStart(b, a))
          .slice(0, 12)
          .map((a) => joinAppointment(db, a))
      : [];

  const toggleVip = async (target: Client) => {
    const isVip = target.tags.includes("VIP");
    await provider.updateClient(target.id, {
      tags: isVip
        ? target.tags.filter((t) => t !== "VIP")
        : [...target.tags, "VIP"],
    });
    toast.success(isVip ? "VIP removed" : "Marked as VIP");
  };

  const addTag = async (target: Client) => {
    const tag = tagDraft.trim();
    if (!tag) return;
    if (!target.tags.includes(tag)) {
      await provider.updateClient(target.id, { tags: [...target.tags, tag] });
    }
    setTagDraft("");
  };

  return (
    <>
      <Sheet open={!!clientId} onOpenChange={onOpenChange}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-md">
          {client && stats && db ? (
            <>
              <SheetHeader className="pb-0">
                <div className="flex items-center gap-3">
                  <Avatar className="size-12">
                    <AvatarFallback className="bg-rose-soft text-rose text-base font-semibold">
                      {initials(clientFullName(client))}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <SheetTitle className="font-serif text-xl">
                      {clientFullName(client)}
                    </SheetTitle>
                    <SheetDescription>
                      Client since{" "}
                      {new Date(client.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        year: "numeric",
                      })}
                      {stats.isReturning ? " · Returning" : " · New"}
                    </SheetDescription>
                  </div>
                </div>
              </SheetHeader>

              <div className="space-y-5 px-4 pb-6">
                {/* Tags */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {client.tags.map((tag) => (
                    <Badge key={tag} variant={tag === "VIP" ? "rose" : "secondary"}>
                      {tag === "VIP" ? <Crown aria-hidden="true" /> : null}
                      {tag}
                    </Badge>
                  ))}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void addTag(client);
                    }}
                    className="flex items-center gap-1"
                  >
                    <Input
                      value={tagDraft}
                      onChange={(e) => setTagDraft(e.target.value)}
                      placeholder="Add tag"
                      className="h-7 w-24 text-xs"
                      aria-label="Add tag"
                    />
                    <Button
                      type="submit"
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Add tag"
                      disabled={!tagDraft.trim()}
                    >
                      <Plus />
                    </Button>
                  </form>
                </div>

                {/* Spend summary */}
                <div className="grid grid-cols-3 gap-2 text-center">
                  {[
                    { label: "Visits", value: String(stats.totalVisits) },
                    { label: "Total spend", value: formatCurrency(stats.totalSpend) },
                    { label: "No-shows", value: String(stats.noShowCount) },
                  ].map((stat) => (
                    <div key={stat.label} className="bg-secondary/60 rounded-lg px-2 py-3">
                      <p className="font-serif text-xl font-semibold">{stat.value}</p>
                      <p className="text-muted-foreground text-[11px] tracking-wide uppercase">
                        {stat.label}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Contact & care */}
                <div className="space-y-2 text-sm">
                  <p className="flex items-center gap-2">
                    <Mail className="text-muted-foreground size-3.5" aria-hidden="true" />
                    {client.email}
                  </p>
                  <p className="flex items-center gap-2">
                    <Phone className="text-muted-foreground size-3.5" aria-hidden="true" />
                    {client.phone}
                  </p>
                  <p className="text-muted-foreground text-xs">
                    Prefers {client.communicationPreference === "any" ? "any channel" : client.communicationPreference}
                    {client.preferredStylistId
                      ? ` · usually sees ${db.stylists.find((s) => s.id === client.preferredStylistId)?.name.split(" ")[0] ?? ""}`
                      : ""}
                  </p>
                  {client.allergies ? (
                    <p className="text-destructive bg-destructive/5 rounded-md px-3 py-2 text-xs">
                      ⚠ {client.allergies}
                    </p>
                  ) : null}
                  {client.notes ? (
                    <p className="bg-secondary/60 rounded-md px-3 py-2 text-xs">
                      {client.notes}
                    </p>
                  ) : null}
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="rose" onClick={() => setBookOpen(true)}>
                    Book appointment
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setEditOpen(true)}>
                    Edit client
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => void toggleVip(client)}>
                    <Crown className="text-gold" />
                    {client.tags.includes("VIP") ? "Remove VIP" : "Mark VIP"}
                  </Button>
                </div>

                <Separator />

                {/* Upcoming + history */}
                {stats.upcoming ? (
                  <div className="border-rose/30 bg-rose-soft/40 rounded-lg border px-3 py-2.5 text-sm">
                    <p className="text-rose text-xs font-medium tracking-wide uppercase">
                      Next appointment
                    </p>
                    <p className="mt-0.5 font-medium">
                      {formatKeyShort(stats.upcoming.date)} at{" "}
                      {formatTime(stats.upcoming.startMin)} ·{" "}
                      {db.services.find((s) => s.id === stats.upcoming?.serviceId)?.name}
                    </p>
                  </div>
                ) : null}

                <div className="space-y-2">
                  <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                    Appointment history
                  </p>
                  {history.length === 0 ? (
                    <p className="text-muted-foreground text-sm">No appointments yet.</p>
                  ) : (
                    <ul className="space-y-1.5">
                      {history.map(({ appointment, service, stylist }) => (
                        <li
                          key={appointment.id}
                          className="flex items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-medium">{service?.name}</p>
                            <p className="text-muted-foreground text-xs">
                              {formatKeyShort(appointment.date)} ·{" "}
                              {stylist?.name.split(" ")[0]} ·{" "}
                              {appointment.price === 0
                                ? "Free"
                                : formatCurrency(appointment.price)}
                            </p>
                          </div>
                          <StatusBadge status={appointment.status} />
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </>
          ) : (
            <SheetHeader>
              <SheetTitle>Client</SheetTitle>
              <SheetDescription>Not found.</SheetDescription>
            </SheetHeader>
          )}
        </SheetContent>
      </Sheet>

      {client ? (
        <>
          <ClientFormDialog
            open={editOpen}
            onOpenChange={setEditOpen}
            client={client}
          />
          <AppointmentFormDialog
            open={bookOpen}
            onOpenChange={setBookOpen}
            prefill={{
              clientId: client.id,
              stylistId: client.preferredStylistId,
            }}
          />
        </>
      ) : null}
    </>
  );
}
