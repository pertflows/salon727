import type {
  Appointment,
  AppointmentStatus,
  Client,
  Database,
  Service,
  Stylist,
} from "@/types";

/** An appointment joined with its related entities for display. */
export interface AppointmentView {
  appointment: Appointment;
  client: Client | undefined;
  stylist: Stylist | undefined;
  service: Service | undefined;
}

export function joinAppointment(
  db: Database,
  appointment: Appointment
): AppointmentView {
  return {
    appointment,
    client: db.clients.find((c) => c.id === appointment.clientId),
    stylist: db.stylists.find((s) => s.id === appointment.stylistId),
    service: db.services.find((s) => s.id === appointment.serviceId),
  };
}

export function sortByStart(a: Appointment, b: Appointment): number {
  return a.date === b.date ? a.startMin - b.startMin : a.date < b.date ? -1 : 1;
}

export interface LifecycleAction {
  status: AppointmentStatus;
  label: string;
  /** Requires an explicit confirmation dialog. */
  confirm?: boolean;
}

/** Valid next lifecycle steps from a given status. */
export function lifecycleActions(status: AppointmentStatus): LifecycleAction[] {
  switch (status) {
    case "requested":
      return [
        { status: "confirmed", label: "Confirm appointment" },
        { status: "cancelled", label: "Cancel", confirm: true },
      ];
    case "confirmed":
      return [
        { status: "checked-in", label: "Check in client" },
        { status: "no-show", label: "Mark no-show", confirm: true },
        { status: "cancelled", label: "Cancel", confirm: true },
      ];
    case "checked-in":
      return [
        { status: "in-service", label: "Start service" },
        { status: "no-show", label: "Mark no-show", confirm: true },
        { status: "cancelled", label: "Cancel", confirm: true },
      ];
    case "in-service":
      return [{ status: "completed", label: "Mark completed", confirm: true }];
    case "completed":
    case "cancelled":
    case "no-show":
      return [];
  }
}
