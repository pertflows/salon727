import type {
  Appointment,
  AppointmentStatus,
  Client,
  DateKey,
  InventoryItem,
  InventoryMovementType,
  NotificationLog,
  SalonSettings,
  ScheduleOverride,
  Service,
  Stylist,
  TimeOff,
  WeeklySchedule,
} from "@/types";

/**
 * Data-access contract for Salon727.
 *
 * The UI only talks to this interface. Today it is implemented by the
 * localStorage-backed MockDataProvider; a future SupabaseDataProvider can
 * implement the same interface without any UI changes (all methods are
 * already async for that reason).
 */

export interface CreateAppointmentInput {
  stylistId: string;
  serviceId: string;
  date: DateKey;
  startMin: number;
  source: Appointment["source"];
  notes?: string;
  staffNotes?: string;
  /** Either an existing client id or details for a new/matched client. */
  client:
    | { kind: "existing"; clientId: string }
    | {
        kind: "details";
        firstName: string;
        lastName: string;
        email: string;
        phone: string;
        isNewClient: boolean;
        communicationPreference: Client["communicationPreference"];
      };
}

export interface RescheduleInput {
  appointmentId: string;
  date: DateKey;
  startMin: number;
  stylistId?: string;
}

export interface AvailabilityQuery {
  serviceId: string;
  date: DateKey;
  /** Restrict to one stylist, or omit for all qualified stylists. */
  stylistId?: string;
}

export interface AvailableSlot {
  startMin: number;
  stylistIds: string[];
}

export interface StockAdjustmentInput {
  itemId: string;
  type: InventoryMovementType;
  /** Positive for stock in, negative for stock out. */
  quantityChange: number;
  note?: string;
}

export interface DataProvider {
  // Stylists
  updateStylist(id: string, patch: Partial<Stylist>): Promise<void>;
  setStylistSchedule(id: string, schedule: WeeklySchedule): Promise<void>;
  addTimeOff(input: Omit<TimeOff, "id">): Promise<TimeOff>;
  removeTimeOff(id: string): Promise<void>;
  addScheduleOverride(input: Omit<ScheduleOverride, "id">): Promise<void>;
  removeScheduleOverride(id: string): Promise<void>;

  // Services
  createService(input: Omit<Service, "id">): Promise<Service>;
  updateService(id: string, patch: Partial<Service>): Promise<void>;
  duplicateService(id: string): Promise<Service | null>;
  setServiceActive(id: string, active: boolean): Promise<void>;

  // Clients
  createClient(
    input: Omit<Client, "id" | "createdAt">
  ): Promise<Client>;
  updateClient(id: string, patch: Partial<Client>): Promise<void>;

  // Appointments
  createAppointment(input: CreateAppointmentInput): Promise<Appointment>;
  updateAppointment(id: string, patch: Partial<Appointment>): Promise<void>;
  rescheduleAppointment(input: RescheduleInput): Promise<void>;
  setAppointmentStatus(id: string, status: AppointmentStatus): Promise<void>;

  // Availability
  getAvailableSlots(query: AvailabilityQuery): Promise<AvailableSlot[]>;

  // Inventory
  createInventoryItem(input: Omit<InventoryItem, "id">): Promise<InventoryItem>;
  updateInventoryItem(id: string, patch: Partial<InventoryItem>): Promise<void>;
  adjustStock(input: StockAdjustmentInput): Promise<void>;

  // Notifications (demo)
  logNotification(input: Omit<NotificationLog, "id" | "at">): Promise<void>;

  // Settings & demo management
  updateSettings(patch: Partial<SalonSettings>): Promise<void>;
  resetDemoData(): Promise<void>;
}
