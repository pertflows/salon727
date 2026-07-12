import type { Appointment, Database, DateKey } from "@/types";
import { getWorkingBlocks } from "@/lib/availability";
import { addDaysToKey, daysBetweenKeys, formatKey, todayKey } from "@/lib/dates";
import { clientFullName } from "@/lib/clients";

/**
 * Analytics derived from the appointment + inventory logs.
 * Pure functions over the Database so the same math can back a future
 * server-side implementation.
 */

export type RangePreset =
  | "today"
  | "this-week"
  | "this-month"
  | "last-30"
  | "last-90";

export interface DateRange {
  start: DateKey;
  end: DateKey;
}

export const RANGE_PRESETS: Array<{ value: RangePreset; label: string }> = [
  { value: "today", label: "Today" },
  { value: "this-week", label: "This week" },
  { value: "this-month", label: "This month" },
  { value: "last-30", label: "Last 30 days" },
  { value: "last-90", label: "Last 90 days" },
];

export function rangeForPreset(preset: RangePreset, now: Date = new Date()): DateRange {
  const today = todayKey(now);
  switch (preset) {
    case "today":
      return { start: today, end: today };
    case "this-week": {
      const start = addDaysToKey(today, -now.getDay());
      return { start, end: today };
    }
    case "this-month": {
      const start = `${today.slice(0, 7)}-01`;
      return { start, end: today };
    }
    case "last-30":
      return { start: addDaysToKey(today, -29), end: today };
    case "last-90":
      return { start: addDaysToKey(today, -89), end: today };
  }
}

function inRange(a: Appointment, range: DateRange): boolean {
  return a.date >= range.start && a.date <= range.end;
}

export interface SeriesPoint {
  date: DateKey;
  label: string;
  revenue: number;
  appointments: number;
}

export interface NamedMetric {
  id: string;
  name: string;
  revenue: number;
  count: number;
}

export interface UtilizationMetric {
  stylistId: string;
  name: string;
  bookedMin: number;
  availableMin: number;
  utilization: number; // 0..1
}

export interface AnalyticsSummary {
  revenue: number;
  completedCount: number;
  totalCount: number;
  cancelledCount: number;
  noShowCount: number;
  cancellationRate: number;
  noShowRate: number;
  averageTicket: number;
  newClientCount: number;
  returningClientCount: number;
  series: SeriesPoint[];
  revenueByStylist: NamedMetric[];
  revenueByService: NamedMetric[];
  utilization: UtilizationMetric[];
  bookingSources: Array<{ source: string; count: number }>;
  topClients: Array<{ id: string; name: string; revenue: number; visits: number }>;
  inventoryUsageCost: number;
}

export function getAnalytics(db: Database, range: DateRange): AnalyticsSummary {
  const appts = db.appointments.filter((a) => inRange(a, range));
  const completed = appts.filter((a) => a.status === "completed");
  const cancelled = appts.filter((a) => a.status === "cancelled");
  const noShows = appts.filter((a) => a.status === "no-show");
  const revenue = completed.reduce((sum, a) => sum + a.price, 0);

  // Daily series
  const dayCount = Math.max(0, daysBetweenKeys(range.start, range.end)) + 1;
  const series: SeriesPoint[] = [];
  for (let i = 0; i < dayCount; i++) {
    const date = addDaysToKey(range.start, i);
    const dayAppts = completed.filter((a) => a.date === date);
    series.push({
      date,
      label: formatKey(date, dayCount > 45 ? "MMM d" : "EEE d"),
      revenue: dayAppts.reduce((sum, a) => sum + a.price, 0),
      appointments: dayAppts.length,
    });
  }

  // Per-stylist revenue + utilization
  const revenueByStylist: NamedMetric[] = [];
  const utilization: UtilizationMetric[] = [];
  for (const stylist of db.stylists) {
    const mine = completed.filter((a) => a.stylistId === stylist.id);
    revenueByStylist.push({
      id: stylist.id,
      name: stylist.name,
      revenue: mine.reduce((sum, a) => sum + a.price, 0),
      count: mine.length,
    });

    let availableMin = 0;
    for (let i = 0; i < dayCount; i++) {
      const date = addDaysToKey(range.start, i);
      const blocks = getWorkingBlocks(
        stylist,
        date,
        db.scheduleOverrides,
        db.timeOff
      );
      availableMin += blocks.reduce((sum, b) => sum + (b.end - b.start), 0);
    }
    const bookedMin = appts
      .filter(
        (a) =>
          a.stylistId === stylist.id &&
          (a.status === "completed" ||
            a.status === "in-service" ||
            a.status === "checked-in" ||
            a.status === "confirmed")
      )
      .reduce((sum, a) => sum + a.durationMin, 0);
    utilization.push({
      stylistId: stylist.id,
      name: stylist.name,
      bookedMin,
      availableMin,
      utilization: availableMin > 0 ? Math.min(1, bookedMin / availableMin) : 0,
    });
  }
  revenueByStylist.sort((a, b) => b.revenue - a.revenue);

  // Per-service revenue/bookings
  const revenueByService: NamedMetric[] = db.services
    .map((service) => {
      const mine = appts.filter((a) => a.serviceId === service.id);
      return {
        id: service.id,
        name: service.name,
        revenue: mine
          .filter((a) => a.status === "completed")
          .reduce((sum, a) => sum + a.price, 0),
        count: mine.length,
      };
    })
    .filter((m) => m.count > 0)
    .sort((a, b) => b.revenue - a.revenue);

  // New vs returning within range
  const newClientCount = appts.filter((a) => a.isNewClient).length;
  const returningClientCount = appts.length - newClientCount;

  // Booking sources
  const sourceCounts = new Map<string, number>();
  for (const a of appts) {
    sourceCounts.set(a.source, (sourceCounts.get(a.source) ?? 0) + 1);
  }
  const bookingSources = [...sourceCounts.entries()]
    .map(([source, count]) => ({ source, count }))
    .sort((a, b) => b.count - a.count);

  // Top clients
  const clientRevenue = new Map<string, { revenue: number; visits: number }>();
  for (const a of completed) {
    const entry = clientRevenue.get(a.clientId) ?? { revenue: 0, visits: 0 };
    entry.revenue += a.price;
    entry.visits += 1;
    clientRevenue.set(a.clientId, entry);
  }
  const topClients = [...clientRevenue.entries()]
    .map(([id, { revenue: rev, visits }]) => {
      const client = db.clients.find((c) => c.id === id);
      return {
        id,
        name: client ? clientFullName(client) : "Unknown client",
        revenue: rev,
        visits,
      };
    })
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 8);

  // Inventory cost of service usage within range
  const rangeStartTime = new Date(range.start + "T00:00:00").getTime();
  const rangeEndTime = new Date(range.end + "T23:59:59").getTime();
  const inventoryUsageCost = db.inventoryMovements
    .filter((m) => {
      const t = new Date(m.at).getTime();
      return (
        (m.type === "service-usage" || m.type === "usage") &&
        t >= rangeStartTime &&
        t <= rangeEndTime
      );
    })
    .reduce((sum, m) => {
      const item = db.inventoryItems.find((i) => i.id === m.itemId);
      return sum + Math.abs(m.quantityChange) * (item?.unitCost ?? 0);
    }, 0);

  const decidedCount = appts.length;
  return {
    revenue,
    completedCount: completed.length,
    totalCount: appts.length,
    cancelledCount: cancelled.length,
    noShowCount: noShows.length,
    cancellationRate: decidedCount > 0 ? cancelled.length / decidedCount : 0,
    noShowRate: decidedCount > 0 ? noShows.length / decidedCount : 0,
    averageTicket: completed.length > 0 ? revenue / completed.length : 0,
    newClientCount,
    returningClientCount,
    series,
    revenueByStylist,
    revenueByService,
    utilization,
    bookingSources,
    topClients,
    inventoryUsageCost,
  };
}
