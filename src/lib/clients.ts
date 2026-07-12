import type { Appointment, Client, DateKey } from "@/types";
import { todayKey } from "@/lib/dates";

/** Derived per-client stats computed from the appointment log. */
export interface ClientStats {
  firstVisit?: DateKey;
  lastVisit?: DateKey;
  totalVisits: number;
  totalSpend: number;
  upcoming?: Appointment;
  noShowCount: number;
  isReturning: boolean;
}

export function getClientStats(
  client: Client,
  appointments: Appointment[],
  now: Date = new Date()
): ClientStats {
  const today = todayKey(now);
  const mine = appointments.filter((a) => a.clientId === client.id);
  const completed = mine
    .filter((a) => a.status === "completed")
    .sort((a, b) => (a.date < b.date ? -1 : 1));
  const upcoming = mine
    .filter(
      (a) =>
        a.date >= today && (a.status === "confirmed" || a.status === "requested")
    )
    .sort((a, b) =>
      a.date === b.date ? a.startMin - b.startMin : a.date < b.date ? -1 : 1
    )[0];

  return {
    firstVisit: completed[0]?.date,
    lastVisit: completed[completed.length - 1]?.date,
    totalVisits: completed.length,
    totalSpend: completed.reduce((sum, a) => sum + a.price, 0),
    upcoming,
    noShowCount: mine.filter((a) => a.status === "no-show").length,
    isReturning: completed.length >= 2,
  };
}

export function clientFullName(client: Client): string {
  return `${client.firstName} ${client.lastName}`;
}
