"use client";

import * as React from "react";
import { CalendarX2, ChevronLeft, ChevronRight } from "lucide-react";

import type { Database, DateKey, Service, Stylist } from "@/types";
import { getSlotsForStylists, type MultiStylistSlot } from "@/lib/availability";
import {
  addDaysToKey,
  formatKey,
  isTodayKey,
  todayKey,
} from "@/lib/dates";
import { cn, formatTime } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";

export interface SelectedSlot {
  date: DateKey;
  startMin: number;
  stylistIds: string[];
}

/**
 * Reusable availability picker: 7-day date strip + time-slot grid.
 * Used by the public booking flow and by staff scheduling dialogs.
 * All slot math comes from the shared availability engine.
 */
export function SlotPicker({
  db,
  service,
  stylists,
  value,
  onSelect,
  excludeAppointmentId,
  now = new Date(),
}: {
  db: Database;
  service: Service;
  /** Candidate stylists (already filtered to those offering the service). */
  stylists: Stylist[];
  value: SelectedSlot | null;
  onSelect: (slot: SelectedSlot | null) => void;
  /** Ignore this appointment when checking conflicts (for rescheduling). */
  excludeAppointmentId?: string;
  now?: Date;
}) {
  const today = todayKey(now);
  const horizon = db.settings.bookingRules.horizonDays;
  const [weekStart, setWeekStart] = React.useState<DateKey>(today);
  const [selectedDate, setSelectedDate] = React.useState<DateKey>(
    value?.date ?? today
  );

  const appointments = React.useMemo(
    () =>
      excludeAppointmentId
        ? db.appointments.filter((a) => a.id !== excludeAppointmentId)
        : db.appointments,
    [db.appointments, excludeAppointmentId]
  );

  const baseInput = React.useMemo(
    () => ({
      service,
      appointments,
      timeOff: db.timeOff,
      scheduleOverrides: db.scheduleOverrides,
      rules: db.settings.bookingRules,
      blockedDates: db.settings.blockedDates,
      now,
    }),
    [service, appointments, db.timeOff, db.scheduleOverrides, db.settings, now]
  );

  const visibleDates = React.useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDaysToKey(weekStart, i)),
    [weekStart]
  );

  const slotsByDate = React.useMemo(() => {
    const map = new Map<DateKey, MultiStylistSlot[]>();
    for (const date of visibleDates) {
      map.set(date, getSlotsForStylists(stylists, { ...baseInput, date }));
    }
    return map;
  }, [visibleDates, stylists, baseInput]);

  const selectedSlots = slotsByDate.get(selectedDate) ?? [];
  const morning = selectedSlots.filter((s) => s.startMin < 720);
  const afternoon = selectedSlots.filter(
    (s) => s.startMin >= 720 && s.startMin < 1020
  );
  const evening = selectedSlots.filter((s) => s.startMin >= 1020);

  const canGoBack = weekStart > today;
  const canGoForward =
    addDaysToKey(weekStart, 7) <= addDaysToKey(today, horizon);

  const groups: Array<{ label: string; slots: MultiStylistSlot[] }> = [
    { label: "Morning", slots: morning },
    { label: "Afternoon", slots: afternoon },
    { label: "Evening", slots: evening },
  ].filter((g) => g.slots.length > 0);

  return (
    <div className="space-y-5">
      {/* Date strip */}
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          disabled={!canGoBack}
          onClick={() => {
            const previous = addDaysToKey(weekStart, -7);
            setWeekStart(previous < today ? today : previous);
          }}
          aria-label="Previous week"
        >
          <ChevronLeft />
        </Button>
        <div className="grid flex-1 grid-cols-7 gap-1.5">
          {visibleDates.map((date) => {
            const daySlots = slotsByDate.get(date) ?? [];
            const hasSlots = daySlots.length > 0;
            const isSelected = date === selectedDate;
            return (
              <button
                key={date}
                type="button"
                disabled={!hasSlots}
                onClick={() => setSelectedDate(date)}
                aria-pressed={isSelected}
                className={cn(
                  "flex flex-col items-center gap-0.5 rounded-lg border px-1 py-2 text-center transition-colors",
                  isSelected
                    ? "border-rose bg-rose-soft text-foreground"
                    : hasSlots
                      ? "bg-card hover:border-rose/40 cursor-pointer"
                      : "text-muted-foreground/50 bg-muted/50 cursor-not-allowed border-transparent"
                )}
              >
                <span className="text-[11px] font-medium tracking-wide uppercase">
                  {isTodayKey(date, now) ? "Today" : formatKey(date, "EEE")}
                </span>
                <span className="text-lg leading-none font-semibold">
                  {formatKey(date, "d")}
                </span>
                <span className="text-muted-foreground text-[10px]">
                  {hasSlots ? `${daySlots.length} slots` : "—"}
                </span>
              </button>
            );
          })}
        </div>
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          disabled={!canGoForward}
          onClick={() => setWeekStart(addDaysToKey(weekStart, 7))}
          aria-label="Next week"
        >
          <ChevronRight />
        </Button>
      </div>

      {/* Slots for the selected date */}
      {groups.length === 0 ? (
        <EmptyState
          icon={CalendarX2}
          title="No openings on this day"
          description="Try another date, a different stylist, or a shorter service — longer appointments need bigger openings."
        />
      ) : (
        <div className="space-y-4">
          {groups.map((group) => (
            <div key={group.label}>
              <p className="text-muted-foreground mb-2 text-xs font-medium tracking-wide uppercase">
                {group.label}
              </p>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
                {group.slots.map((slot) => {
                  const isSelected =
                    value?.date === selectedDate &&
                    value?.startMin === slot.startMin;
                  return (
                    <Button
                      key={slot.startMin}
                      type="button"
                      variant={isSelected ? "rose" : "outline"}
                      size="sm"
                      onClick={() =>
                        onSelect(
                          isSelected
                            ? null
                            : {
                                date: selectedDate,
                                startMin: slot.startMin,
                                stylistIds: slot.stylistIds,
                              }
                        )
                      }
                      aria-pressed={isSelected}
                    >
                      {formatTime(slot.startMin)}
                    </Button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
