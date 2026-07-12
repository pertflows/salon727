/**
 * Core domain types for Salon727.
 *
 * Date/time conventions (chosen to avoid timezone bugs in a browser demo):
 * - Calendar dates are local-date strings in `yyyy-MM-dd` format ("date keys").
 * - Times of day are minutes since local midnight (e.g. 9:30 AM = 570).
 * - Exact instants (createdAt, checkedInAt, ...) are ISO 8601 strings.
 */

export type ID = string;

/** yyyy-MM-dd */
export type DateKey = string;

/** A contiguous working period within a day, minutes since midnight. */
export interface WorkBlock {
  /** inclusive start, minutes since midnight */
  start: number;
  /** exclusive end, minutes since midnight */
  end: number;
}

/** Schedule for a single weekday. Multiple blocks model lunch/breaks. */
export interface DaySchedule {
  enabled: boolean;
  blocks: WorkBlock[];
}

/** Index 0 = Sunday ... 6 = Saturday. Always length 7. */
export type WeeklySchedule = DaySchedule[];

export interface ScheduleOverride {
  id: ID;
  stylistId: ID;
  date: DateKey;
  /** "off" = not working that date; "custom" = use `blocks` instead of the weekly schedule */
  type: "off" | "custom";
  blocks?: WorkBlock[];
  note?: string;
}

export interface TimeOff {
  id: ID;
  stylistId: ID;
  startDate: DateKey;
  endDate: DateKey; // inclusive
  reason?: string;
}

/** Per-stylist customization of a service they are assigned to. */
export interface StylistServiceOverride {
  serviceId: ID;
  /** Explicitly stop offering an assigned service without unassigning it. */
  offered?: boolean;
  price?: number;
  durationMin?: number;
}

export interface Stylist {
  id: ID;
  slug: string;
  name: string;
  title: string;
  bio: string;
  email: string;
  phone: string;
  instagram?: string;
  /** Two hex colors used for the locally-generated avatar gradient. */
  avatarGradient: [string, string];
  /** Accent color used to distinguish this stylist on the calendar. */
  calendarColor: string;
  specialties: string[];
  active: boolean;
  hiredAt: DateKey;
  weeklySchedule: WeeklySchedule;
  serviceOverrides: StylistServiceOverride[];
}

export const SERVICE_CATEGORIES = [
  "Color",
  "Cuts",
  "Styling",
  "Treatments",
  "Consultation",
] as const;
export type ServiceCategory = (typeof SERVICE_CATEGORIES)[number];

export interface ServiceInventoryUsage {
  itemId: ID;
  /** Quantity of the item's unit consumed per performed service. */
  quantity: number;
}

export interface Service {
  id: ID;
  slug: string;
  name: string;
  description: string;
  category: ServiceCategory;
  durationMin: number;
  /** Cleanup/turnover time reserved after the service. */
  bufferMin: number;
  price: number;
  priceType: "fixed" | "starting-at";
  active: boolean;
  assignedStylistIds: ID[];
  inventoryUsage: ServiceInventoryUsage[];
}

export const APPOINTMENT_STATUSES = [
  "requested",
  "confirmed",
  "checked-in",
  "in-service",
  "completed",
  "cancelled",
  "no-show",
] as const;
export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

export type AppointmentSource = "online" | "phone" | "walk-in" | "staff";

export interface AppointmentStatusChange {
  status: AppointmentStatus;
  at: string; // ISO instant
}

export interface Appointment {
  id: ID;
  clientId: ID;
  stylistId: ID;
  serviceId: ID;
  date: DateKey;
  /** minutes since midnight */
  startMin: number;
  /** startMin + durationMin (buffer excluded; see bufferMin) */
  endMin: number;
  durationMin: number;
  bufferMin: number;
  price: number;
  status: AppointmentStatus;
  source: AppointmentSource;
  /** Notes provided by the client during booking. */
  notes?: string;
  /** Internal notes, staff only. */
  staffNotes?: string;
  createdAt: string;
  isNewClient: boolean;
  reminderStatus: "not-scheduled" | "scheduled" | "sent";
  checkedInAt?: string;
  startedAt?: string;
  completedAt?: string;
  cancelledAt?: string;
  /** Guards against double-deducting inventory when editing completed appointments. */
  inventoryDeducted: boolean;
  statusHistory: AppointmentStatusChange[];
}

export type CommunicationPreference = "email" | "sms" | "phone" | "any";

export interface Client {
  id: ID;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  preferredStylistId?: ID;
  notes?: string;
  allergies?: string;
  preferredServiceIds: ID[];
  communicationPreference: CommunicationPreference;
  tags: string[];
  createdAt: string;
}

export const INVENTORY_CATEGORIES = [
  "Hair Color",
  "Developer",
  "Shampoo & Conditioner",
  "Styling Products",
  "Foils & Supplies",
  "Gloves & Disposables",
  "Retail Products",
  "Cleaning Supplies",
] as const;
export type InventoryCategory = (typeof INVENTORY_CATEGORIES)[number];

export interface InventoryItem {
  id: ID;
  name: string;
  sku: string;
  category: InventoryCategory;
  brand: string;
  vendor: string;
  /** e.g. "tube", "bottle", "roll", "box" */
  unit: string;
  quantityOnHand: number;
  reorderLevel: number;
  targetStockLevel: number;
  unitCost: number;
  retailPrice?: number;
  location: string;
  lastRestockedAt?: DateKey;
  active: boolean;
  notes?: string;
}

export type InventoryMovementType =
  | "restock"
  | "usage"
  | "damage"
  | "adjustment"
  | "service-usage";

export interface InventoryMovement {
  id: ID;
  itemId: ID;
  type: InventoryMovementType;
  /** Positive = stock in, negative = stock out. */
  quantityChange: number;
  note?: string;
  at: string;
  appointmentId?: ID;
}

export interface NotificationLog {
  id: ID;
  type: "confirmation" | "reminder" | "cancellation" | "low-stock";
  channel: "email" | "sms" | "in-app";
  to: string;
  appointmentId?: ID;
  status: "sent" | "scheduled";
  at: string;
  message: string;
}

export interface BookingRules {
  /** Minimum notice before a bookable slot, in minutes. */
  minNoticeMin: number;
  /** How far into the future customers can book, in days. */
  horizonDays: number;
  /** Slot granularity in minutes. */
  slotIncrementMin: number;
  /** Default buffer applied to newly created services. */
  defaultBufferMin: number;
  cancellationPolicy: string;
  confirmationMessage: string;
}

export interface NotificationPreferences {
  emailConfirmations: boolean;
  smsReminders: boolean;
  reminderHoursBefore: number;
  lowStockAlerts: boolean;
}

export interface SalonInfo {
  name: string;
  tagline: string;
  phone: string;
  email: string;
  location: string;
  instagram: string;
}

export interface SalonSettings {
  info: SalonInfo;
  /** Salon-wide opening hours, index 0 = Sunday. */
  hours: WeeklySchedule;
  bookingRules: BookingRules;
  notifications: NotificationPreferences;
  /** Salon-wide closures (holidays etc.), yyyy-MM-dd. */
  blockedDates: DateKey[];
}

/** The entire persisted demo database. */
export interface Database {
  schemaVersion: number;
  seededAt: string;
  stylists: Stylist[];
  services: Service[];
  clients: Client[];
  appointments: Appointment[];
  timeOff: TimeOff[];
  scheduleOverrides: ScheduleOverride[];
  inventoryItems: InventoryItem[];
  inventoryMovements: InventoryMovement[];
  notifications: NotificationLog[];
  settings: SalonSettings;
}

/** Demo-only role selector (stands in for future auth). */
export type DemoRole =
  | { kind: "owner" }
  | { kind: "manager" }
  | { kind: "stylist"; stylistId: ID };

export const STATUS_LABELS: Record<AppointmentStatus, string> = {
  requested: "Requested",
  confirmed: "Confirmed",
  "checked-in": "Checked In",
  "in-service": "In Service",
  completed: "Completed",
  cancelled: "Cancelled",
  "no-show": "No Show",
};

/** Statuses that occupy time on the calendar / block availability. */
export const ACTIVE_STATUSES: AppointmentStatus[] = [
  "requested",
  "confirmed",
  "checked-in",
  "in-service",
  "completed",
];
