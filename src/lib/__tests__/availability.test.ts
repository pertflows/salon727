import { describe, expect, it } from "vitest";

import type {
  Appointment,
  BookingRules,
  Service,
  Stylist,
  TimeOff,
} from "@/types";
import { getAvailableSlots, getSlotsForStylists } from "@/lib/availability";

/** 9:00–17:00, all seven days, no breaks — keeps the math easy to verify. */
const openDay = { enabled: true, blocks: [{ start: 540, end: 1020 }] };

const stylist: Stylist = {
  id: "st_test",
  slug: "test-stylist",
  name: "Test Stylist",
  title: "Stylist",
  bio: "",
  email: "test@example.com",
  phone: "",
  avatarGradient: ["#000", "#fff"],
  calendarColor: "#b76e79",
  specialties: [],
  active: true,
  hiredAt: "2020-01-01",
  weeklySchedule: Array.from({ length: 7 }, () => ({
    ...openDay,
    blocks: [...openDay.blocks],
  })),
  serviceOverrides: [],
};

function makeService(overrides: Partial<Service>): Service {
  return {
    id: "svc_test",
    slug: "test-service",
    name: "Test Service",
    description: "",
    category: "Styling",
    durationMin: 30,
    bufferMin: 0,
    price: 50,
    priceType: "fixed",
    active: true,
    assignedStylistIds: [stylist.id],
    inventoryUsage: [],
    ...overrides,
  };
}

const rules: BookingRules = {
  minNoticeMin: 120,
  horizonDays: 60,
  slotIncrementMin: 15,
  defaultBufferMin: 10,
  cancellationPolicy: "",
  confirmationMessage: "",
};

// A fixed "now" well before the test date so notice rules don't interfere.
const now = new Date(2026, 6, 6, 8, 0, 0); // Mon Jul 6, 2026 8:00 AM local
const date = "2026-07-10"; // Friday, 4 days out

const baseInput = {
  stylist,
  date,
  appointments: [] as Appointment[],
  timeOff: [] as TimeOff[],
  scheduleOverrides: [],
  rules,
  blockedDates: [] as string[],
  now,
};

function makeAppointment(overrides: Partial<Appointment>): Appointment {
  return {
    id: "apt_test",
    clientId: "cl_x",
    stylistId: stylist.id,
    serviceId: "svc_other",
    date,
    startMin: 600,
    endMin: 660,
    durationMin: 60,
    bufferMin: 0,
    price: 100,
    status: "confirmed",
    source: "online",
    createdAt: now.toISOString(),
    isNewClient: false,
    reminderStatus: "scheduled",
    inventoryDeducted: false,
    statusHistory: [],
    ...overrides,
  };
}

describe("getAvailableSlots", () => {
  it("offers more slots for a short service than a long one", () => {
    const short = getAvailableSlots({
      ...baseInput,
      service: makeService({ durationMin: 30 }),
    });
    const long = getAvailableSlots({
      ...baseInput,
      service: makeService({ durationMin: 180 }),
    });
    expect(short.length).toBeGreaterThan(long.length);
    // 8h day, 15-min grid: 30m service fits until 16:30 → 31 starts
    expect(short).toHaveLength(31);
    // 180m service fits until 14:00 → 21 starts
    expect(long).toHaveLength(21);
  });

  it("never offers a slot that would run past the end of the working day", () => {
    const service = makeService({ durationMin: 45, bufferMin: 15 });
    const slots = getAvailableSlots({ ...baseInput, service });
    const dayEnd = 1020;
    for (const start of slots) {
      expect(start + 45 + 15).toBeLessThanOrEqual(dayEnd);
    }
    expect(slots[slots.length - 1]).toBe(dayEnd - 60);
  });

  it("removes slots that conflict with existing appointments (incl. buffer)", () => {
    const service = makeService({ durationMin: 30, bufferMin: 0 });
    const busy = makeAppointment({
      startMin: 600, // 10:00–11:00 + 15m cleanup
      endMin: 660,
      bufferMin: 15,
    });
    const slots = getAvailableSlots({
      ...baseInput,
      service,
      appointments: [busy],
    });
    // Anything overlapping 10:00–11:15 must be gone (9:45 start overlaps too).
    for (const banned of [585, 600, 615, 630, 645, 660]) {
      expect(slots).not.toContain(banned);
    }
    expect(slots).toContain(570); // 9:30 ends exactly at 10:00 — allowed
    expect(slots).toContain(675); // 11:15 starts as cleanup ends — allowed
  });

  it("ignores cancelled appointments when checking conflicts", () => {
    const service = makeService({ durationMin: 30 });
    const cancelled = makeAppointment({ status: "cancelled" });
    const slots = getAvailableSlots({
      ...baseInput,
      service,
      appointments: [cancelled],
    });
    expect(slots).toContain(600);
  });

  it("returns no slots during time off", () => {
    const service = makeService({});
    const timeOff: TimeOff[] = [
      { id: "to_1", stylistId: stylist.id, startDate: date, endDate: date },
    ];
    expect(getAvailableSlots({ ...baseInput, service, timeOff })).toHaveLength(0);
  });

  it("returns no slots on salon-wide blocked dates", () => {
    const service = makeService({});
    expect(
      getAvailableSlots({ ...baseInput, service, blockedDates: [date] })
    ).toHaveLength(0);
  });

  it("respects the minimum booking notice for same-day slots", () => {
    const service = makeService({ durationMin: 30 });
    // Booking for "today" at 10:00 AM with 2h notice → nothing before 12:00.
    const sameDayNow = new Date(2026, 6, 10, 10, 0, 0);
    const slots = getAvailableSlots({ ...baseInput, service, now: sameDayNow });
    expect(slots.length).toBeGreaterThan(0);
    expect(Math.min(...slots)).toBeGreaterThanOrEqual(720);
  });

  it("respects the booking horizon and past dates", () => {
    const service = makeService({});
    expect(
      getAvailableSlots({ ...baseInput, service, date: "2026-07-05" })
    ).toHaveLength(0); // before "today"
    expect(
      getAvailableSlots({ ...baseInput, service, date: "2026-12-01" })
    ).toHaveLength(0); // beyond 60-day horizon
  });

  it("excludes stylists who do not offer the service", () => {
    const service = makeService({ assignedStylistIds: ["someone_else"] });
    expect(getAvailableSlots({ ...baseInput, service })).toHaveLength(0);
  });

  it("applies per-stylist duration overrides", () => {
    const service = makeService({ durationMin: 30 });
    const customized: Stylist = {
      ...stylist,
      serviceOverrides: [{ serviceId: service.id, durationMin: 480 }],
    };
    // 480m service in an 8h day: exactly one slot at open.
    const slots = getAvailableSlots({ ...baseInput, stylist: customized, service });
    expect(slots).toEqual([540]);
  });
});

describe("getSlotsForStylists", () => {
  it("merges availability across stylists for first-available booking", () => {
    const second: Stylist = { ...stylist, id: "st_two", slug: "two" };
    const service = makeService({
      durationMin: 30,
      assignedStylistIds: [stylist.id, second.id],
    });
    const busyFirst = makeAppointment({
      stylistId: stylist.id,
      startMin: 540,
      endMin: 570,
    });
    const slots = getSlotsForStylists([stylist, second], {
      date: baseInput.date,
      timeOff: baseInput.timeOff,
      scheduleOverrides: baseInput.scheduleOverrides,
      rules: baseInput.rules,
      blockedDates: baseInput.blockedDates,
      now: baseInput.now,
      service,
      appointments: [busyFirst],
    });
    const opening = slots.find((s) => s.startMin === 540);
    expect(opening).toBeDefined();
    // Only the free stylist is offered at 9:00.
    expect(opening!.stylistIds).toEqual([second.id]);
    const later = slots.find((s) => s.startMin === 600);
    expect(later!.stylistIds).toHaveLength(2);
  });
});
