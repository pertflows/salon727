"use client";

import * as React from "react";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { CalendarPlus, Search } from "lucide-react";

import { joinAppointment, sortByStart } from "@/lib/appointments";
import { clientFullName } from "@/lib/clients";
import { todayKey } from "@/lib/dates";
import { STATUS_LABELS, APPOINTMENT_STATUSES } from "@/types";
import { useDatabase } from "@/hooks/use-salon";
import { useDemoRole } from "@/hooks/use-demo-role";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader } from "@/components/dashboard/page-header";
import { AppointmentsList } from "@/components/appointments/appointments-list";
import { AppointmentDrawer } from "@/components/appointments/appointment-drawer";
import { AppointmentFormDialog } from "@/components/appointments/appointment-form-dialog";

type TimeTab = "upcoming" | "past" | "all";

function AppointmentsPageInner() {
  const db = useDatabase();
  const { role } = useDemoRole();
  const searchParams = useSearchParams();

  const [search, setSearch] = React.useState("");
  const [stylistFilter, setStylistFilter] = React.useState("all");
  const [serviceFilter, setServiceFilter] = React.useState("all");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [dateFilter, setDateFilter] = React.useState("");
  const [tab, setTab] = React.useState<TimeTab>("upcoming");
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [createOpen, setCreateOpen] = React.useState(
    searchParams.get("new") === "1"
  );

  if (!db) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-96 rounded-xl" />
      </div>
    );
  }

  const today = todayKey();
  const lockedStylistId = role.kind === "stylist" ? role.stylistId : null;

  const filtered = db.appointments
    .filter((a) => {
      if (lockedStylistId && a.stylistId !== lockedStylistId) return false;
      if (stylistFilter !== "all" && a.stylistId !== stylistFilter) return false;
      if (serviceFilter !== "all" && a.serviceId !== serviceFilter) return false;
      if (statusFilter !== "all" && a.status !== statusFilter) return false;
      if (dateFilter && a.date !== dateFilter) return false;
      if (tab === "upcoming" && a.date < today) return false;
      if (tab === "past" && a.date >= today) return false;
      if (search) {
        const view = joinAppointment(db, a);
        const haystack = [
          view.client ? clientFullName(view.client) : "",
          view.service?.name ?? "",
          view.stylist?.name ?? "",
          a.notes ?? "",
          a.staffNotes ?? "",
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(search.toLowerCase())) return false;
      }
      return true;
    })
    .sort((a, b) => (tab === "past" ? sortByStart(b, a) : sortByStart(a, b)))
    .slice(0, 200)
    .map((a) => joinAppointment(db, a));

  return (
    <>
      <PageHeader
        title="Appointments"
        description={
          lockedStylistId
            ? "Your appointments — switch the demo role to see the whole salon."
            : "Search, filter, and manage every appointment in the salon."
        }
        actions={
          <Button variant="rose" onClick={() => setCreateOpen(true)}>
            <CalendarPlus data-icon="inline-start" />
            New appointment
          </Button>
        }
      />

      {/* Filters */}
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search
            className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2"
            aria-hidden="true"
          />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search client, service, notes…"
            className="w-56 pl-8"
            aria-label="Search appointments"
          />
        </div>
        {!lockedStylistId ? (
          <Select value={stylistFilter} onValueChange={setStylistFilter}>
            <SelectTrigger size="sm" aria-label="Filter by stylist">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All stylists</SelectItem>
              {db.stylists.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : null}
        <Select value={serviceFilter} onValueChange={setServiceFilter}>
          <SelectTrigger size="sm" aria-label="Filter by service">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All services</SelectItem>
            {db.services.map((s) => (
              <SelectItem key={s.id} value={s.id}>
                {s.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger size="sm" aria-label="Filter by status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {APPOINTMENT_STATUSES.map((status) => (
              <SelectItem key={status} value={status}>
                {STATUS_LABELS[status]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="h-8 w-40"
          aria-label="Filter by date"
        />
        {(stylistFilter !== "all" ||
          serviceFilter !== "all" ||
          statusFilter !== "all" ||
          dateFilter ||
          search) && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setSearch("");
              setStylistFilter("all");
              setServiceFilter("all");
              setStatusFilter("all");
              setDateFilter("");
            }}
          >
            Clear filters
          </Button>
        )}
        <div className="ml-auto">
          <Tabs value={tab} onValueChange={(v) => setTab(v as TimeTab)}>
            <TabsList>
              <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
              <TabsTrigger value="past">Past</TabsTrigger>
              <TabsTrigger value="all">All</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </div>

      <AppointmentsList views={filtered} onSelect={setSelectedId} />

      <AppointmentDrawer
        appointmentId={selectedId}
        onOpenChange={(open) => !open && setSelectedId(null)}
      />
      <AppointmentFormDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        prefill={lockedStylistId ? { stylistId: lockedStylistId } : undefined}
      />
    </>
  );
}

export default function AppointmentsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-xl" />}>
      <AppointmentsPageInner />
    </Suspense>
  );
}
