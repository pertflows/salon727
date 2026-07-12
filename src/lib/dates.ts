import {
  addDays,
  differenceInCalendarDays,
  format,
  isBefore,
  isSameDay,
  parse,
  startOfDay,
  startOfWeek,
} from "date-fns";
import type { DateKey } from "@/types";

const KEY_FORMAT = "yyyy-MM-dd";

export function toDateKey(date: Date): DateKey {
  return format(date, KEY_FORMAT);
}

export function fromDateKey(key: DateKey): Date {
  return parse(key, KEY_FORMAT, new Date());
}

export function todayKey(now: Date = new Date()): DateKey {
  return toDateKey(now);
}

export function addDaysToKey(key: DateKey, days: number): DateKey {
  return toDateKey(addDays(fromDateKey(key), days));
}

/** 0 = Sunday ... 6 = Saturday */
export function weekdayOfKey(key: DateKey): number {
  return fromDateKey(key).getDay();
}

export function isKeyBefore(a: DateKey, b: DateKey): boolean {
  return a < b; // yyyy-MM-dd sorts lexicographically
}

export function isKeyInRange(key: DateKey, start: DateKey, end: DateKey): boolean {
  return key >= start && key <= end;
}

export function daysBetweenKeys(from: DateKey, to: DateKey): number {
  return differenceInCalendarDays(fromDateKey(to), fromDateKey(from));
}

export function formatKey(key: DateKey, pattern: string): string {
  return format(fromDateKey(key), pattern);
}

/** "Mon, Mar 3" style label */
export function formatKeyShort(key: DateKey): string {
  return format(fromDateKey(key), "EEE, MMM d");
}

/** "Monday, March 3, 2026" style label */
export function formatKeyLong(key: DateKey): string {
  return format(fromDateKey(key), "EEEE, MMMM d, yyyy");
}

export function isTodayKey(key: DateKey, now: Date = new Date()): boolean {
  return isSameDay(fromDateKey(key), now);
}

export function isPastKey(key: DateKey, now: Date = new Date()): boolean {
  return isBefore(fromDateKey(key), startOfDay(now));
}

/** Date keys for the week containing `key`, starting on Sunday. */
export function weekKeys(key: DateKey): DateKey[] {
  const start = startOfWeek(fromDateKey(key));
  return Array.from({ length: 7 }, (_, i) => toDateKey(addDays(start, i)));
}

/** Minutes since midnight for a Date, in local time. */
export function minutesOfDay(date: Date): number {
  return date.getHours() * 60 + date.getMinutes();
}

/** Combine a date key and minutes-since-midnight into a local Date. */
export function keyAndMinutesToDate(key: DateKey, minutes: number): Date {
  const d = fromDateKey(key);
  d.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
  return d;
}
