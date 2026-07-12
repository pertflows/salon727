import type {
  Appointment,
  AppointmentStatus,
  Client,
  InventoryItem,
  NotificationLog,
  SalonSettings,
  ScheduleOverride,
  Service,
  Stylist,
  TimeOff,
  WeeklySchedule,
} from "@/types";
import type {
  AvailabilityQuery,
  AvailableSlot,
  CreateAppointmentInput,
  DataProvider,
  RescheduleInput,
  StockAdjustmentInput,
} from "@/lib/data-provider/types";
import { getEffectiveService, getSlotsForStylists } from "@/lib/availability";
import { deductInventoryForAppointment } from "@/lib/inventory";
import { generateId } from "@/lib/utils";
import { MockStore } from "@/lib/mock-provider/store";

/**
 * localStorage-backed implementation of the DataProvider contract.
 * All reads used by the UI go through reactive hooks (useDatabase); this
 * class owns writes and business rules.
 */
export class MockDataProvider implements DataProvider {
  constructor(private store: MockStore) {}

  // ---- Stylists -----------------------------------------------------------

  async updateStylist(id: string, patch: Partial<Stylist>): Promise<void> {
    this.store.mutate((db) => {
      const stylist = db.stylists.find((s) => s.id === id);
      if (stylist) Object.assign(stylist, patch);
    });
  }

  async setStylistSchedule(id: string, schedule: WeeklySchedule): Promise<void> {
    await this.updateStylist(id, { weeklySchedule: schedule });
  }

  async addTimeOff(input: Omit<TimeOff, "id">): Promise<TimeOff> {
    const entry: TimeOff = { ...input, id: generateId("to") };
    this.store.mutate((db) => {
      db.timeOff.push(entry);
    });
    return entry;
  }

  async removeTimeOff(id: string): Promise<void> {
    this.store.mutate((db) => {
      db.timeOff = db.timeOff.filter((t) => t.id !== id);
    });
  }

  async addScheduleOverride(input: Omit<ScheduleOverride, "id">): Promise<void> {
    this.store.mutate((db) => {
      // One override per stylist per date.
      db.scheduleOverrides = db.scheduleOverrides.filter(
        (o) => !(o.stylistId === input.stylistId && o.date === input.date)
      );
      db.scheduleOverrides.push({ ...input, id: generateId("so") });
    });
  }

  async removeScheduleOverride(id: string): Promise<void> {
    this.store.mutate((db) => {
      db.scheduleOverrides = db.scheduleOverrides.filter((o) => o.id !== id);
    });
  }

  // ---- Services -----------------------------------------------------------

  async createService(input: Omit<Service, "id">): Promise<Service> {
    const service: Service = { ...input, id: generateId("svc") };
    this.store.mutate((db) => {
      db.services.push(service);
    });
    return service;
  }

  async updateService(id: string, patch: Partial<Service>): Promise<void> {
    this.store.mutate((db) => {
      const service = db.services.find((s) => s.id === id);
      if (service) Object.assign(service, patch);
    });
  }

  async duplicateService(id: string): Promise<Service | null> {
    let copy: Service | null = null;
    this.store.mutate((db) => {
      const original = db.services.find((s) => s.id === id);
      if (!original) return;
      copy = {
        ...structuredClone(original),
        id: generateId("svc"),
        slug: `${original.slug}-copy`,
        name: `${original.name} (Copy)`,
        active: false,
      };
      db.services.push(copy);
    });
    return copy;
  }

  async setServiceActive(id: string, active: boolean): Promise<void> {
    await this.updateService(id, { active });
  }

  // ---- Clients ------------------------------------------------------------

  async createClient(input: Omit<Client, "id" | "createdAt">): Promise<Client> {
    const client: Client = {
      ...input,
      id: generateId("cl"),
      createdAt: new Date().toISOString(),
    };
    this.store.mutate((db) => {
      db.clients.push(client);
    });
    return client;
  }

  async updateClient(id: string, patch: Partial<Client>): Promise<void> {
    this.store.mutate((db) => {
      const client = db.clients.find((c) => c.id === id);
      if (client) Object.assign(client, patch);
    });
  }

  // ---- Appointments -------------------------------------------------------

  async createAppointment(input: CreateAppointmentInput): Promise<Appointment> {
    let created: Appointment | null = null;

    this.store.mutate((db) => {
      const stylist = db.stylists.find((s) => s.id === input.stylistId);
      const service = db.services.find((s) => s.id === input.serviceId);
      if (!stylist || !service) return;

      let clientId: string;
      let isNewClient: boolean;
      if (input.client.kind === "existing") {
        clientId = input.client.clientId;
        isNewClient = false;
      } else {
        const details = input.client;
        // Match returning clients by email so repeat bookings link up.
        const existing = db.clients.find(
          (c) => c.email.toLowerCase() === details.email.toLowerCase()
        );
        if (existing) {
          clientId = existing.id;
          isNewClient = false;
        } else {
          const client: Client = {
            id: generateId("cl"),
            firstName: details.firstName,
            lastName: details.lastName,
            email: details.email,
            phone: details.phone,
            preferredStylistId: input.stylistId,
            preferredServiceIds: [input.serviceId],
            communicationPreference: details.communicationPreference,
            tags: [],
            createdAt: new Date().toISOString(),
          };
          db.clients.push(client);
          clientId = client.id;
          isNewClient = true;
        }
      }

      const effective = getEffectiveService(stylist, service);
      const now = new Date().toISOString();
      created = {
        id: generateId("apt"),
        clientId,
        stylistId: input.stylistId,
        serviceId: input.serviceId,
        date: input.date,
        startMin: input.startMin,
        endMin: input.startMin + effective.durationMin,
        durationMin: effective.durationMin,
        bufferMin: effective.bufferMin,
        price: effective.price,
        status: input.source === "online" ? "confirmed" : "confirmed",
        source: input.source,
        notes: input.notes,
        staffNotes: input.staffNotes,
        createdAt: now,
        isNewClient,
        reminderStatus: "scheduled",
        inventoryDeducted: false,
        statusHistory: [{ status: "confirmed", at: now }],
      };
      db.appointments.push(created);

      const client = db.clients.find((c) => c.id === clientId);
      db.notifications.unshift({
        id: generateId("ntf"),
        type: "confirmation",
        channel:
          client?.communicationPreference === "email" ? "email" : "sms",
        to: client ? `${client.firstName} ${client.lastName}` : "Client",
        appointmentId: created.id,
        status: "sent",
        at: now,
        message: db.settings.bookingRules.confirmationMessage,
      });
    });

    if (!created) {
      throw new Error("Could not create appointment: stylist or service not found.");
    }
    return created;
  }

  async updateAppointment(id: string, patch: Partial<Appointment>): Promise<void> {
    this.store.mutate((db) => {
      const appointment = db.appointments.find((a) => a.id === id);
      if (appointment) Object.assign(appointment, patch);
    });
  }

  async rescheduleAppointment(input: RescheduleInput): Promise<void> {
    this.store.mutate((db) => {
      const appointment = db.appointments.find(
        (a) => a.id === input.appointmentId
      );
      if (!appointment) return;
      appointment.date = input.date;
      appointment.startMin = input.startMin;
      appointment.endMin = input.startMin + appointment.durationMin;
      if (input.stylistId) appointment.stylistId = input.stylistId;
      appointment.reminderStatus = "scheduled";
    });
  }

  async setAppointmentStatus(
    id: string,
    status: AppointmentStatus
  ): Promise<void> {
    this.store.mutate((db) => {
      const appointment = db.appointments.find((a) => a.id === id);
      if (!appointment) return;
      const now = new Date().toISOString();
      appointment.status = status;
      appointment.statusHistory.push({ status, at: now });
      if (status === "checked-in") appointment.checkedInAt = now;
      if (status === "in-service") appointment.startedAt = now;
      if (status === "completed") {
        appointment.completedAt = now;
        deductInventoryForAppointment(db, appointment.id);
      }
      if (status === "cancelled") {
        appointment.cancelledAt = now;
        const client = db.clients.find((c) => c.id === appointment.clientId);
        db.notifications.unshift({
          id: generateId("ntf"),
          type: "cancellation",
          channel:
            client?.communicationPreference === "email" ? "email" : "sms",
          to: client ? `${client.firstName} ${client.lastName}` : "Client",
          appointmentId: appointment.id,
          status: "sent",
          at: now,
          message:
            "Your Salon727 appointment has been cancelled. We hope to see you again soon!",
        });
      }
    });
  }

  // ---- Availability -------------------------------------------------------

  async getAvailableSlots(query: AvailabilityQuery): Promise<AvailableSlot[]> {
    const db = this.store.getSnapshot();
    if (!db) return [];
    const service = db.services.find((s) => s.id === query.serviceId);
    if (!service) return [];

    const stylists = db.stylists.filter((stylist) => {
      if (query.stylistId && stylist.id !== query.stylistId) return false;
      return getEffectiveService(stylist, service).offered;
    });

    return getSlotsForStylists(stylists, {
      service,
      date: query.date,
      appointments: db.appointments,
      timeOff: db.timeOff,
      scheduleOverrides: db.scheduleOverrides,
      rules: db.settings.bookingRules,
      blockedDates: db.settings.blockedDates,
      now: new Date(),
    });
  }

  // ---- Inventory ----------------------------------------------------------

  async createInventoryItem(
    input: Omit<InventoryItem, "id">
  ): Promise<InventoryItem> {
    const item: InventoryItem = { ...input, id: generateId("inv") };
    this.store.mutate((db) => {
      db.inventoryItems.push(item);
    });
    return item;
  }

  async updateInventoryItem(
    id: string,
    patch: Partial<InventoryItem>
  ): Promise<void> {
    this.store.mutate((db) => {
      const item = db.inventoryItems.find((i) => i.id === id);
      if (item) Object.assign(item, patch);
    });
  }

  async adjustStock(input: StockAdjustmentInput): Promise<void> {
    this.store.mutate((db) => {
      const item = db.inventoryItems.find((i) => i.id === input.itemId);
      if (!item) return;
      item.quantityOnHand = Math.max(
        0,
        Math.round((item.quantityOnHand + input.quantityChange) * 100) / 100
      );
      if (input.type === "restock") {
        item.lastRestockedAt = new Date().toISOString().slice(0, 10);
      }
      db.inventoryMovements.unshift({
        id: generateId("mov"),
        itemId: input.itemId,
        type: input.type,
        quantityChange: input.quantityChange,
        note: input.note,
        at: new Date().toISOString(),
      });
    });
  }

  // ---- Notifications ------------------------------------------------------

  async logNotification(
    input: Omit<NotificationLog, "id" | "at">
  ): Promise<void> {
    this.store.mutate((db) => {
      db.notifications.unshift({
        ...input,
        id: generateId("ntf"),
        at: new Date().toISOString(),
      });
    });
  }

  // ---- Settings & demo management ----------------------------------------

  async updateSettings(patch: Partial<SalonSettings>): Promise<void> {
    this.store.mutate((db) => {
      db.settings = { ...db.settings, ...patch };
    });
  }

  async resetDemoData(): Promise<void> {
    this.store.reset();
  }
}
