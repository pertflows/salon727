import type {
  Appointment,
  AppointmentStatus,
  Database,
  InventoryMovement,
  NotificationLog,
  ScheduleOverride,
  Service,
  Stylist,
  TimeOff,
} from "@/types";
import { getEffectiveService, getWorkingBlocks } from "@/lib/availability";
import { addDaysToKey, keyAndMinutesToDate, minutesOfDay, todayKey } from "@/lib/dates";
import { DEFAULT_SETTINGS } from "@/data/salon";
import { buildClients, INVENTORY_ITEMS, SERVICES, STYLISTS } from "@/data/catalog";

export const SCHEMA_VERSION = 1;

/** Deterministic PRNG so seeded data is stable within a session and testable. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const HISTORY_DAYS = 84;
const FUTURE_DAYS = 13;

function pick<T>(rng: () => number, items: T[]): T {
  return items[Math.floor(rng() * items.length)]!;
}

function buildTimeOff(today: string): TimeOff[] {
  return [
    {
      id: "to_mia_next_week",
      stylistId: "st_mia",
      startDate: addDaysToKey(today, 6),
      endDate: addDaysToKey(today, 7),
      reason: "Advanced balayage workshop (NYC)",
    },
    {
      id: "to_chloe_vacation",
      stylistId: "st_chloe",
      startDate: addDaysToKey(today, 18),
      endDate: addDaysToKey(today, 24),
      reason: "Vacation",
    },
    {
      id: "to_sofia_past",
      stylistId: "st_sofia",
      startDate: addDaysToKey(today, -20),
      endDate: addDaysToKey(today, -18),
      reason: "Family trip",
    },
  ];
}

function buildScheduleOverrides(today: string): ScheduleOverride[] {
  // Danielle leaves early next Friday for a school event.
  let date = addDaysToKey(today, 1);
  while (new Date(date + "T00:00:00").getDay() !== 5) {
    date = addDaysToKey(date, 1);
  }
  return [
    {
      id: "so_danielle_short_friday",
      stylistId: "st_danielle",
      date,
      type: "custom",
      blocks: [{ start: 540, end: 780 }],
      note: "Leaving at 1pm — school recital",
    },
  ];
}

interface GenContext {
  rng: () => number;
  now: Date;
  today: string;
  clients: ReturnType<typeof buildClients>;
  timeOff: TimeOff[];
  overrides: ScheduleOverride[];
  seenClientIds: Set<string>;
  counter: { value: number };
}

function servicesFor(stylist: Stylist): Service[] {
  return SERVICES.filter((s) => getEffectiveService(stylist, s).offered);
}

/** Weight bookable services so cuts/blowouts occur more often than balayage. */
function weightedService(rng: () => number, options: Service[]): Service {
  const weights = options.map((s) =>
    s.durationMin <= 45 ? 4 : s.durationMin <= 90 ? 2 : 1
  );
  const total = weights.reduce((a, b) => a + b, 0);
  let roll = rng() * total;
  for (let i = 0; i < options.length; i++) {
    roll -= weights[i]!;
    if (roll <= 0) return options[i]!;
  }
  return options[options.length - 1]!;
}

function statusForPast(rng: () => number): AppointmentStatus {
  const roll = rng();
  if (roll < 0.87) return "completed";
  if (roll < 0.94) return "cancelled";
  return "no-show";
}

function generateDayAppointments(
  ctx: GenContext,
  stylist: Stylist,
  date: string,
  dayOffset: number
): Appointment[] {
  const { rng, now } = ctx;
  const blocks = getWorkingBlocks(stylist, date, ctx.overrides, ctx.timeOff);
  if (blocks.length === 0) return [];

  const options = servicesFor(stylist).filter((s) => s.id !== "svc_consultation");
  if (options.length === 0) return [];

  const results: Appointment[] = [];
  // Future days are intentionally lighter so the booking demo has open slots.
  const fillFactor = dayOffset > 0 ? 0.45 : 0.75;

  for (const block of blocks) {
    let cursor = block.start + (rng() < 0.4 ? 15 : 0);
    while (cursor < block.end) {
      if (rng() > fillFactor) {
        cursor += 30;
        continue;
      }
      const service = weightedService(rng, options);
      const effective = getEffectiveService(stylist, service);
      const total = effective.durationMin + effective.bufferMin;
      if (cursor + total > block.end) break;

      const clientPool = ctx.clients.filter(
        (c) => !c.preferredStylistId || c.preferredStylistId === stylist.id
      );
      const client = pick(rng, clientPool.length > 0 ? clientPool : ctx.clients);
      // First-ever visit, plus a small share of "new to the salon" bookings
      // so new-client metrics stay realistic in recent date ranges.
      const isNewClient = !ctx.seenClientIds.has(client.id) || rng() < 0.06;
      ctx.seenClientIds.add(client.id);

      const startDateTime = keyAndMinutesToDate(date, cursor);
      const isPast = startDateTime.getTime() < now.getTime();
      let status: AppointmentStatus;
      if (isPast) {
        status = statusForPast(rng);
        // Appointments in progress right now
        if (
          date === ctx.today &&
          status === "completed" &&
          cursor + effective.durationMin > minutesOfDay(now)
        ) {
          status = "in-service";
        }
      } else {
        status = rng() < 0.75 ? "confirmed" : "requested";
      }

      const createdAt = new Date(
        startDateTime.getTime() - (3 + Math.floor(rng() * 18)) * 86_400_000
      ).toISOString();
      const id = `apt_seed_${String(ctx.counter.value++).padStart(4, "0")}`;
      const completed = status === "completed";

      results.push({
        id,
        clientId: client.id,
        stylistId: stylist.id,
        serviceId: service.id,
        date,
        startMin: cursor,
        endMin: cursor + effective.durationMin,
        durationMin: effective.durationMin,
        bufferMin: effective.bufferMin,
        price: effective.price,
        status,
        source: rng() < 0.6 ? "online" : rng() < 0.8 ? "phone" : "walk-in",
        notes: undefined,
        staffNotes: undefined,
        createdAt,
        isNewClient,
        reminderStatus: isPast ? "sent" : dayOffset <= 1 ? "sent" : "scheduled",
        checkedInAt: completed || status === "in-service"
          ? new Date(startDateTime.getTime() - 5 * 60_000).toISOString()
          : undefined,
        startedAt: completed || status === "in-service"
          ? startDateTime.toISOString()
          : undefined,
        completedAt: completed
          ? new Date(
              startDateTime.getTime() + effective.durationMin * 60_000
            ).toISOString()
          : undefined,
        cancelledAt:
          status === "cancelled"
            ? new Date(startDateTime.getTime() - 26 * 3_600_000).toISOString()
            : undefined,
        inventoryDeducted: completed,
        statusHistory: [
          { status: "confirmed", at: createdAt },
          ...(status !== "confirmed"
            ? [{ status, at: startDateTime.toISOString() }]
            : []),
        ],
      });

      cursor += total + (rng() < 0.5 ? 0 : rng() < 0.7 ? 15 : 30);
    }
  }
  return results;
}

function buildMovements(now: Date): InventoryMovement[] {
  const movements: InventoryMovement[] = [];
  let i = 0;
  for (const item of INVENTORY_ITEMS) {
    const daysAgo = 14 + ((i * 7) % 35);
    movements.push({
      id: `mov_seed_restock_${item.id}`,
      itemId: item.id,
      type: "restock",
      quantityChange: Math.max(4, Math.round(item.targetStockLevel * 0.6)),
      note: `Restock from ${item.vendor}`,
      at: new Date(now.getTime() - daysAgo * 86_400_000).toISOString(),
    });
    i++;
  }
  // A few recent usage entries so the history view has variety.
  const usage: Array<[string, number, string]> = [
    ["inv_color_7a", -2, "Toner mixes — Saturday color block"],
    ["inv_developer_30", -1, "Highlight sessions"],
    ["inv_gloves", -1, "Weekly floor stock"],
    ["inv_barbicide", -2, "Station sanitation"],
  ];
  usage.forEach(([itemId, qty, note], idx) => {
    movements.push({
      id: `mov_seed_usage_${idx}`,
      itemId,
      type: "usage",
      quantityChange: qty,
      note,
      at: new Date(now.getTime() - (2 + idx) * 86_400_000).toISOString(),
    });
  });
  return movements;
}

function buildNotifications(
  appointments: Appointment[],
  clients: ReturnType<typeof buildClients>,
  now: Date,
  today: string
): NotificationLog[] {
  const upcoming = appointments
    .filter((a) => a.date >= today && (a.status === "confirmed" || a.status === "requested"))
    .slice(0, 6);
  return upcoming.map((a, i) => {
    const client = clients.find((c) => c.id === a.clientId);
    const sent = i < 3;
    return {
      id: `ntf_seed_${i}`,
      type: sent ? "reminder" : "confirmation",
      channel: client?.communicationPreference === "email" ? "email" : "sms",
      to: client ? `${client.firstName} ${client.lastName}` : "Client",
      appointmentId: a.id,
      status: sent ? "sent" : "scheduled",
      at: new Date(now.getTime() - i * 3_600_000).toISOString(),
      message: sent
        ? `Reminder: your appointment at Salon727 is coming up. Reply C to confirm.`
        : `Salon727 booking confirmation — we look forward to seeing you!`,
    };
  });
}

/** Build the full demo database relative to `now`. */
export function buildSeedDatabase(now: Date = new Date()): Database {
  const today = todayKey(now);
  const clients = buildClients(now);
  const timeOff = buildTimeOff(today);
  const overrides = buildScheduleOverrides(today);

  const ctx: GenContext = {
    rng: mulberry32(727727),
    now,
    today,
    clients,
    timeOff,
    overrides,
    seenClientIds: new Set(),
    counter: { value: 0 },
  };

  const appointments: Appointment[] = [];
  for (let offset = -HISTORY_DAYS; offset <= FUTURE_DAYS; offset++) {
    const date = addDaysToKey(today, offset);
    for (const stylist of STYLISTS) {
      appointments.push(...generateDayAppointments(ctx, stylist, date, offset));
    }
  }

  return {
    schemaVersion: SCHEMA_VERSION,
    seededAt: now.toISOString(),
    stylists: structuredClone(STYLISTS),
    services: structuredClone(SERVICES),
    clients,
    appointments,
    timeOff,
    scheduleOverrides: overrides,
    inventoryItems: structuredClone(INVENTORY_ITEMS),
    inventoryMovements: buildMovements(now),
    notifications: buildNotifications(appointments, clients, now, today),
    settings: structuredClone(DEFAULT_SETTINGS),
  };
}
