"use client";

import * as React from "react";
import { CalendarRange, ChevronLeft, ChevronRight } from "lucide-react";
import { addDays, addMonths } from "date-fns";

import type { AppointmentView } from "@/lib/appointments";
import { joinAppointment, sortByStart } from "@/lib/appointments";
import { getWorkingBlocks } from "@/lib/availability";
import {
  addDaysToKey,
  formatKey,
  fromDateKey,
  isKeyInRange,
  toDateKey,
  todayKey,
  weekKeys,
} from "@/lib/dates";
import { clientFullName } from "@/lib/clients";
import { cn, formatTime } from "@/lib/utils";
import type { DateKey } from "@/types";
import { APPOINTMENT_STATUSES, STATUS_LABELS } from "@/types";
import { useDatabase } from "@/hooks/use-salon";
import { useDemoRole } from "@/hooks/use-demo-role";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState } from "@/components/shared/empty-state";
import { StatusBadge } from "@/components/shared/status-badge";
import { TimeGrid, type TimeGridColumn } from "@/components/calendar/time-grid";
import { MonthGrid } from "@/components/calendar/month-grid";
import { AppointmentDrawer } from "@/components/appointments/appointment-drawer";
import {
  AppointmentFormDialog,
  type AppointmentFormPrefill,
} from "@/components/appointments/appointment-form-dialog";

type CalendarViewMode = "day" | "week" | "month" | "agenda";

export function SalonCalendar() {
  const db = useDatabase();
  const { role } = useDemoRole();

  const [view, setView] = React.useState<CalendarViewMode>("week");
  const [anchor, setAnchor] = React.useState<DateKey>(todayKey());
  const [stylistIds, setStylistIds] = React.useState<Set<string> | null>(null);
  const [serviceFilter, setServiceFilter] = React.useState("all");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [createPrefill, setCreatePrefill] =
    React.useState<AppointmentFormPrefill | null>(null);

  if (!db) {
    return <Skeleton className="h-[32rem] rounded-xl" />;
  }

  const lockedStylistId = role.kind === "stylist" ? role.stylistId : null;
  const visibleStylists = db.stylists.filter((s) => {
    if (lockedStylistId) return s.id === lockedStylistId;
    if (stylistIds === null) return true;
    return stylistIds.has(s.id);
  });

  const toggleStylist = (id: string) => {
    setStylistIds((current) => {
      const all = new Set(db.stylists.map((s) => s.id));
      const next = new Set(current ?? all);
      if (next.has(id)) {
        next.delete(id);
        if (next.size === 0) return all; // never empty — reset to all
      } else {
        next.add(id);
      }
      return next.size === all.size ? null : next;
    });
  };

  const matchesFilters = (view: AppointmentView): boolean => {
    const a = view.appointment;
    if (!visibleStylists.some((s) => s.id === a.stylistId)) return false;
    if (serviceFilter !== "all" && a.serviceId !== serviceFilter) return false;
    if (statusFilter !== "all" && a.status !== statusFilter) return false;
    return true;
  };

  const eventsForDate = (date: DateKey): AppointmentView[] =>
    db.appointments
      .filter((a) => a.date === date)
      .sort(sortByStart)
      .map((a) => joinAppointment(db, a))
      .filter(matchesFilters);

  const navigate = (direction: -1 | 1) => {
    const current = fromDateKey(anchor);
    if (view === "day") setAnchor(toDateKey(addDays(current, direction)));
    else if (view === "week")
      setAnchor(toDateKey(addDays(current, direction * 7)));
    else if (view === "month")
      setAnchor(toDateKey(addMonths(current, direction)));
    else setAnchor(toDateKey(addDays(current, direction * 14)));
  };

  const headerLabel =
    view === "month"
      ? formatKey(anchor, "MMMM yyyy")
      : view === "day"
        ? formatKey(anchor, "EEEE, MMMM d")
        : view === "week"
          ? `Week of ${formatKey(weekKeys(anchor)[0]!, "MMM d")}`
          : `${formatKey(anchor, "MMM d")} onward`;

  const timeOffLabel = (stylistId: string, date: DateKey): string | undefined => {
    const entry = db.timeOff.find(
      (t) => t.stylistId === stylistId && isKeyInRange(date, t.startDate, t.endDate)
    );
    if (entry) return entry.reason ? `Time off — ${entry.reason}` : "Time off";
    const override = db.scheduleOverrides.find(
      (o) => o.stylistId === stylistId && o.date === date && o.type === "off"
    );
    if (override) return override.note ?? "Off";
    return undefined;
  };

  // --- View content -------------------------------------------------------

  let content: React.ReactNode;
  if (view === "day") {
    const columns: TimeGridColumn[] = visibleStylists.map((stylist) => {
      const blocks = getWorkingBlocks(
        stylist,
        anchor,
        db.scheduleOverrides,
        db.timeOff
      );
      return {
        key: stylist.id,
        stylistId: stylist.id,
        header: (
          <span className="flex items-center justify-center gap-1.5">
            <span
              aria-hidden="true"
              className="size-2 rounded-full"
              style={{ backgroundColor: stylist.calendarColor }}
            />
            {stylist.name.split(" ")[0]}
          </span>
        ),
        events: eventsForDate(anchor).filter(
          (v) => v.appointment.stylistId === stylist.id
        ),
        workBlocks: blocks,
        offLabel: blocks.length === 0 ? (timeOffLabel(stylist.id, anchor) ?? "Not scheduled") : undefined,
      };
    });
    content = (
      <TimeGrid
        columns={columns}
        date={anchor}
        onEventClick={setSelectedId}
        onSlotClick={({ stylistId, startMin }) =>
          setCreatePrefill({ date: anchor, startMin, stylistId })
        }
      />
    );
  } else if (view === "week") {
    const days = weekKeys(anchor);
    const columns: TimeGridColumn[] = days.map((date) => {
      // Union of all visible stylists' working blocks for background shading.
      const blocks = visibleStylists.flatMap((stylist) =>
        getWorkingBlocks(stylist, date, db.scheduleOverrides, db.timeOff)
      );
      return {
        key: date,
        header: (
          <span
            className={cn(
              date === todayKey() && "text-rose",
              "flex flex-col leading-tight"
            )}
          >
            <span className="text-[11px] font-normal tracking-wide uppercase">
              {formatKey(date, "EEE")}
            </span>
            <span>{formatKey(date, "d")}</span>
          </span>
        ),
        events: eventsForDate(date),
        workBlocks: blocks,
        stylistId: lockedStylistId ?? undefined,
      };
    });
    content = (
      <TimeGrid
        columns={columns}
        onEventClick={setSelectedId}
        onSlotClick={({ columnKey, stylistId, startMin }) =>
          setCreatePrefill({ date: columnKey, startMin, stylistId })
        }
      />
    );
  } else if (view === "month") {
    const eventsByDate = new Map<DateKey, AppointmentView[]>();
    for (const a of db.appointments) {
      if (!a.date.startsWith(anchor.slice(0, 7))) continue;
      const joined = joinAppointment(db, a);
      if (!matchesFilters(joined)) continue;
      const list = eventsByDate.get(a.date) ?? [];
      list.push(joined);
      eventsByDate.set(a.date, list);
    }
    for (const list of eventsByDate.values()) {
      list.sort((x, y) => sortByStart(x.appointment, y.appointment));
    }
    content = (
      <MonthGrid
        anchor={anchor}
        eventsByDate={eventsByDate}
        onDayClick={(date) => {
          setAnchor(date);
          setView("day");
        }}
        onEventClick={setSelectedId}
      />
    );
  } else {
    // Agenda: next 14 days from anchor
    const days = Array.from({ length: 14 }, (_, i) => addDaysToKey(anchor, i));
    const groups = days
      .map((date) => ({ date, events: eventsForDate(date) }))
      .filter((g) => g.events.length > 0);
    content =
      groups.length === 0 ? (
        <EmptyState
          icon={CalendarRange}
          title="Nothing scheduled in this window"
          description="Try navigating to another period or removing filters."
        />
      ) : (
        <div className="space-y-6">
          {groups.map((group) => (
            <section key={group.date} aria-label={formatKey(group.date, "EEEE, MMMM d")}>
              <h3
                className={cn(
                  "mb-2 text-sm font-semibold",
                  group.date === todayKey() && "text-rose"
                )}
              >
                {group.date === todayKey()
                  ? "Today"
                  : formatKey(group.date, "EEEE, MMMM d")}
              </h3>
              <ul className="bg-card divide-y rounded-xl border shadow-soft">
                {group.events.map(({ appointment, client, service, stylist }) => (
                  <li key={appointment.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(appointment.id)}
                      className="hover:bg-secondary/50 flex w-full flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-left text-sm transition-colors"
                    >
                      <span className="w-20 shrink-0 font-medium">
                        {formatTime(appointment.startMin)}
                      </span>
                      <span
                        aria-hidden="true"
                        className="size-2 shrink-0 rounded-full"
                        style={{
                          backgroundColor: stylist?.calendarColor ?? "#b76e79",
                        }}
                      />
                      <span className="min-w-0 flex-1">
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
                ))}
              </ul>
            </section>
          ))}
        </div>
      );
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => navigate(-1)}
            aria-label="Previous"
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setAnchor(todayKey())}
          >
            Today
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => navigate(1)}
            aria-label="Next"
          >
            <ChevronRight />
          </Button>
        </div>
        <h2 className="min-w-40 font-serif text-lg font-semibold">
          {headerLabel}
        </h2>
        <div className="ml-auto flex flex-wrap items-center gap-2">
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
          <Tabs
            value={view}
            onValueChange={(v) => setView(v as CalendarViewMode)}
          >
            <TabsList>
              <TabsTrigger value="day">Day</TabsTrigger>
              <TabsTrigger value="week">Week</TabsTrigger>
              <TabsTrigger value="month">Month</TabsTrigger>
              <TabsTrigger value="agenda">Agenda</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </div>

      {/* Stylist filter chips */}
      {!lockedStylistId ? (
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by stylist">
          {db.stylists.map((stylist) => {
            const active = visibleStylists.some((s) => s.id === stylist.id);
            return (
              <button
                key={stylist.id}
                type="button"
                onClick={() => toggleStylist(stylist.id)}
                aria-pressed={active}
                className={cn(
                  "flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                  active
                    ? "bg-card border-border"
                    : "bg-muted text-muted-foreground border-transparent opacity-60"
                )}
              >
                <span
                  aria-hidden="true"
                  className="size-2 rounded-full"
                  style={{ backgroundColor: stylist.calendarColor }}
                />
                {stylist.name.split(" ")[0]}
              </button>
            );
          })}
          {stylistIds !== null ? (
            <Button
              variant="ghost"
              size="sm"
              className="h-6 px-2 text-xs"
              onClick={() => setStylistIds(null)}
            >
              Show all
            </Button>
          ) : null}
        </div>
      ) : null}

      {content}

      <AppointmentDrawer
        appointmentId={selectedId}
        onOpenChange={(open) => !open && setSelectedId(null)}
      />
      <AppointmentFormDialog
        open={createPrefill !== null}
        onOpenChange={(open) => !open && setCreatePrefill(null)}
        prefill={createPrefill ?? undefined}
      />
    </div>
  );
}
