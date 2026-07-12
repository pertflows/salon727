import type { Appointment, Database, InventoryItem } from "@/types";
import { generateId } from "@/lib/utils";

/**
 * Inventory business logic, separated from UI and from the store so it can
 * be unit-tested and reused by a future Supabase provider (as an RPC or
 * server-side function).
 */

export interface PlannedDeduction {
  item: InventoryItem;
  quantity: number;
}

/** What completing this appointment would deduct (for the confirmation UI). */
export function getPlannedDeductions(
  db: Database,
  appointment: Appointment
): PlannedDeduction[] {
  const service = db.services.find((s) => s.id === appointment.serviceId);
  if (!service) return [];
  const deductions: PlannedDeduction[] = [];
  for (const usage of service.inventoryUsage) {
    const item = db.inventoryItems.find((i) => i.id === usage.itemId);
    if (item) deductions.push({ item, quantity: usage.quantity });
  }
  return deductions;
}

/**
 * Deduct service inventory usage for a completed appointment.
 * Idempotent: guarded by `appointment.inventoryDeducted`, so editing or
 * re-completing an appointment never deducts twice.
 */
export function deductInventoryForAppointment(
  db: Database,
  appointmentId: string
): boolean {
  const appointment = db.appointments.find((a) => a.id === appointmentId);
  if (!appointment || appointment.inventoryDeducted) return false;

  const deductions = getPlannedDeductions(db, appointment);
  const at = new Date().toISOString();
  for (const { item, quantity } of deductions) {
    item.quantityOnHand = Math.max(
      0,
      Math.round((item.quantityOnHand - quantity) * 100) / 100
    );
    db.inventoryMovements.unshift({
      id: generateId("mov"),
      itemId: item.id,
      type: "service-usage",
      quantityChange: -quantity,
      note: `Service usage — appointment ${appointment.id}`,
      at,
      appointmentId: appointment.id,
    });
  }
  appointment.inventoryDeducted = true;
  return true;
}

export function isLowStock(item: InventoryItem): boolean {
  return item.quantityOnHand > 0 && item.quantityOnHand <= item.reorderLevel;
}

export function isOutOfStock(item: InventoryItem): boolean {
  return item.quantityOnHand <= 0;
}

/** Quantity to order to reach the target stock level. */
export function suggestedReorderQuantity(item: InventoryItem): number {
  return Math.max(0, Math.ceil(item.targetStockLevel - item.quantityOnHand));
}

/** Total cost value of on-hand stock. */
export function inventoryValue(items: InventoryItem[]): number {
  return items.reduce(
    (sum, item) => sum + item.quantityOnHand * item.unitCost,
    0
  );
}
