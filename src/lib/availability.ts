import type {
  Appointment,
  BookingRules,
  DateKey,
  DaySchedule,
  ScheduleOverride,
  Service,
  Stylist,
  TimeOff,
  WorkBlock,
} from "@/types";
import { ACTIVE_STATUSES } from "@/types";
import {
  addDaysToKey,
  daysBetweenKeys,
  isKeyInRange,
  keyAndMinutesToDate,
  todayKey,
  weekdayOfKey,
} from "@/lib/dates";

/**
 * Pure availability engine. All functions are side-effect free so the same
 * logic drives the public booking flow, the staff calendar, and unit tests.
 */

export interface EffectiveService {
  serviceId: string;
  offered: boolean;
  durationMin: number;
  bufferMin: number;
  price: number;
}

/** Resolve a service's duration/price/buffer for a specific stylist. */
export function getEffectiveService(
  stylist: Stylist,
  service: Service
): EffectiveService {
  const assigned = service.assignedStylistIds.includes(stylist.id);
  const override = stylist.serviceOverrides.find(
    (o) => o.serviceId === service.id
  );
  const offered =
    service.active &&
    stylist.active &&
    assigned &&
    (override?.offered ?? true);
  return {
    serviceId: service.id,
    offered,
    durationMin: override?.durationMin ?? service.durationMin,
    bufferMin: service.bufferMin,
    price: override?.price ?? service.price,
  };
}

export interface AvailabilityInput {
  stylist: Stylist;
  service: Service;
  date: DateKey;
  /** All appointments (any stylist); filtered internally. */
  appointments: Appointment[];
  timeOff: TimeOff[];
  scheduleOverrides: ScheduleOverride[];
  rules: BookingRules;
  blockedDates: DateKey[];
  now: Date;
}

/** The working blocks in effect for a stylist on a given date. */
export function getWorkingBlocks(
  stylist: Stylist,
  date: DateKey,
  scheduleOverrides: ScheduleOverride[],
  timeOff: TimeOff[]
): WorkBlock[] {
  const off = timeOff.some(
    (t) =>
      t.stylistId === stylist.id && isKeyInRange(date, t.startDate, t.endDate)
  );
  if (off) return [];

  const override = scheduleOverrides.find(
    (o) => o.stylistId === stylist.id && o.date === date
  );
  if (override) {
    if (override.type === "off") return [];
    return override.blocks ?? [];
  }

  const day: DaySchedule | undefined =
    stylist.weeklySchedule[weekdayOfKey(date)];
  if (!day || !day.enabled) return [];
  return day.blocks;
}

/** Appointments that occupy the stylist's time on a date. */
function busyIntervals(
  stylistId: string,
  date: DateKey,
  appointments: Appointment[]
): Array<{ start: number; end: number }> {
  return appointments
    .filter(
      (a) =>
        a.stylistId === stylistId &&
        a.date === date &&
        ACTIVE_STATUSES.includes(a.status)
    )
    .map((a) => ({ start: a.startMin, end: a.endMin + a.bufferMin }));
}

/**
 * Available start times (minutes since midnight) for a stylist + service on
 * a date. Respects schedule, breaks, time off, conflicts, buffers, booking
 * notice, and the booking horizon.
 */
export function getAvailableSlots(input: AvailabilityInput): number[] {
  const {
    stylist,
    service,
    date,
    appointments,
    timeOff,
    scheduleOverrides,
    rules,
    blockedDates,
    now,
  } = input;

  const effective = getEffectiveService(stylist, service);
  if (!effective.offered) return [];

  const today = todayKey(now);
  const offset = daysBetweenKeys(today, date);
  if (offset < 0 || offset > rules.horizonDays) return [];
  if (blockedDates.includes(date)) return [];

  const blocks = getWorkingBlocks(stylist, date, scheduleOverrides, timeOff);
  if (blocks.length === 0) return [];

  const total = effective.durationMin + effective.bufferMin;
  const busy = busyIntervals(stylist.id, date, appointments);
  const earliestAllowed = new Date(now.getTime() + rules.minNoticeMin * 60_000);

  const slots: number[] = [];
  for (const block of blocks) {
    // Align candidate starts to the slot increment grid.
    const firstAligned =
      Math.ceil(block.start / rules.slotIncrementMin) * rules.slotIncrementMin;
    for (
      let start = firstAligned;
      start + total <= block.end;
      start += rules.slotIncrementMin
    ) {
      const end = start + total;
      const conflicts = busy.some((b) => start < b.end && end > b.start);
      if (conflicts) continue;
      if (keyAndMinutesToDate(date, start) < earliestAllowed) continue;
      slots.push(start);
    }
  }
  return slots;
}

export interface MultiStylistSlot {
  startMin: number;
  /** Stylists free at this time, in input order. */
  stylistIds: string[];
}

/** Union of availability across stylists (for "first available"). */
export function getSlotsForStylists(
  stylists: Stylist[],
  base: Omit<AvailabilityInput, "stylist">
): MultiStylistSlot[] {
  const byStart = new Map<number, string[]>();
  for (const stylist of stylists) {
    for (const start of getAvailableSlots({ ...base, stylist })) {
      const list = byStart.get(start) ?? [];
      list.push(stylist.id);
      byStart.set(start, list);
    }
  }
  return [...byStart.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([startMin, stylistIds]) => ({ startMin, stylistIds }));
}

/** Dates within the horizon that have at least one opening (for calendar dots). */
export function getDatesWithAvailability(
  stylists: Stylist[],
  base: Omit<AvailabilityInput, "stylist" | "date">,
  fromDate: DateKey,
  days: number
): Set<DateKey> {
  const result = new Set<DateKey>();
  for (let i = 0; i < days; i++) {
    const date = addDaysToKey(fromDate, i);
    const hasAny = stylists.some(
      (stylist) =>
        getAvailableSlots({ ...base, stylist, date }).length > 0
    );
    if (hasAny) result.add(date);
  }
  return result;
}

/** Would an appointment at this time conflict with existing ones? */
export function hasConflict(
  appointments: Appointment[],
  candidate: {
    stylistId: string;
    date: DateKey;
    startMin: number;
    endMin: number;
    bufferMin: number;
    ignoreAppointmentId?: string;
  }
): boolean {
  return appointments.some((a) => {
    if (a.id === candidate.ignoreAppointmentId) return false;
    if (a.stylistId !== candidate.stylistId || a.date !== candidate.date)
      return false;
    if (!ACTIVE_STATUSES.includes(a.status)) return false;
    const aEnd = a.endMin + a.bufferMin;
    const cEnd = candidate.endMin + candidate.bufferMin;
    return candidate.startMin < aEnd && cEnd > a.startMin;
  });
}
