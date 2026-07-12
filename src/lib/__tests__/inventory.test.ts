import { describe, expect, it } from "vitest";

import type { Database } from "@/types";
import { buildSeedDatabase } from "@/data/seed";
import {
  deductInventoryForAppointment,
  getPlannedDeductions,
  suggestedReorderQuantity,
} from "@/lib/inventory";

function dbWithCompletableAppointment(): {
  db: Database;
  appointmentId: string;
} {
  const db = buildSeedDatabase(new Date(2026, 6, 8, 12, 0, 0));
  // Find a seeded appointment whose service consumes inventory and which
  // has not had inventory deducted yet.
  const appointment = db.appointments.find((a) => {
    if (a.inventoryDeducted) return false;
    const service = db.services.find((s) => s.id === a.serviceId);
    return (service?.inventoryUsage.length ?? 0) > 0;
  });
  if (!appointment) throw new Error("Seed produced no suitable appointment");
  return { db, appointmentId: appointment.id };
}

describe("deductInventoryForAppointment", () => {
  it("deducts mapped quantities exactly once", () => {
    const { db, appointmentId } = dbWithCompletableAppointment();
    const appointment = db.appointments.find((a) => a.id === appointmentId)!;
    const planned = getPlannedDeductions(db, appointment);
    expect(planned.length).toBeGreaterThan(0);

    const before = new Map(
      planned.map(({ item }) => [item.id, item.quantityOnHand])
    );
    const movementsBefore = db.inventoryMovements.length;

    expect(deductInventoryForAppointment(db, appointmentId)).toBe(true);

    for (const { item, quantity } of planned) {
      const expected = Math.max(
        0,
        Math.round((before.get(item.id)! - quantity) * 100) / 100
      );
      expect(item.quantityOnHand).toBe(expected);
    }
    expect(db.inventoryMovements.length).toBe(movementsBefore + planned.length);
    expect(appointment.inventoryDeducted).toBe(true);
  });

  it("does not deduct twice when called again (edit after completion)", () => {
    const { db, appointmentId } = dbWithCompletableAppointment();
    expect(deductInventoryForAppointment(db, appointmentId)).toBe(true);

    const snapshot = db.inventoryItems.map((i) => i.quantityOnHand);
    const movementCount = db.inventoryMovements.length;

    // Second completion attempt must be a no-op.
    expect(deductInventoryForAppointment(db, appointmentId)).toBe(false);
    expect(db.inventoryItems.map((i) => i.quantityOnHand)).toEqual(snapshot);
    expect(db.inventoryMovements.length).toBe(movementCount);
  });
});

describe("suggestedReorderQuantity", () => {
  it("suggests enough to reach the target stock level", () => {
    const { db } = dbWithCompletableAppointment();
    const item = db.inventoryItems.find((i) => i.id === "inv_gloves")!;
    expect(suggestedReorderQuantity(item)).toBe(
      item.targetStockLevel - item.quantityOnHand
    );
  });
});
