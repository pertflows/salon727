import type { SalonInfo, SalonSettings, WeeklySchedule } from "@/types";

/**
 * Centralized demo salon information.
 * Replace these values (or edit them in Dashboard → Settings) to rebrand.
 */
export const SALON_INFO: SalonInfo = {
  name: "Salon727",
  tagline: "Modern hair artistry in the heart of Long Island",
  phone: "(516) 555-0727",
  email: "hello@salon727.com",
  location: "Long Island, New York",
  instagram: "@salon727",
};

/** Salon opening hours. Index 0 = Sunday. */
export const SALON_HOURS: WeeklySchedule = [
  { enabled: false, blocks: [] }, // Sunday
  { enabled: false, blocks: [] }, // Monday
  { enabled: true, blocks: [{ start: 540, end: 1140 }] }, // Tue 9–7
  { enabled: true, blocks: [{ start: 540, end: 1140 }] }, // Wed 9–7
  { enabled: true, blocks: [{ start: 540, end: 1140 }] }, // Thu 9–7
  { enabled: true, blocks: [{ start: 540, end: 1140 }] }, // Fri 9–7
  { enabled: true, blocks: [{ start: 540, end: 1020 }] }, // Sat 9–5
];

export const DEFAULT_SETTINGS: SalonSettings = {
  info: SALON_INFO,
  hours: SALON_HOURS,
  bookingRules: {
    minNoticeMin: 120,
    horizonDays: 60,
    slotIncrementMin: 15,
    defaultBufferMin: 10,
    cancellationPolicy:
      "We kindly ask for at least 24 hours notice to cancel or reschedule. Late cancellations may be subject to a fee of 50% of the scheduled service.",
    confirmationMessage:
      "You're booked at Salon727! We can't wait to see you. Please arrive 5–10 minutes early so we can get you settled in.",
  },
  notifications: {
    emailConfirmations: true,
    smsReminders: true,
    reminderHoursBefore: 24,
    lowStockAlerts: true,
  },
  blockedDates: [],
};
