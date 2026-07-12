// @vitest-environment jsdom
import { describe, expect, it } from "vitest";

import { MockStore } from "@/lib/mock-provider/store";

const STORAGE_KEY = "salon727.db.v1";

describe("MockStore persistence", () => {
  it("seeds on first load and persists to localStorage", () => {
    window.localStorage.clear();
    const store = new MockStore();
    const db = store.getSnapshot();
    expect(db).not.toBeNull();
    expect(db!.stylists.length).toBe(5);
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeTruthy();
  });

  it("persists mutations and restores them in a new store instance", () => {
    window.localStorage.clear();
    const store = new MockStore();
    store.mutate((db) => {
      db.settings.info.name = "Renamed Salon";
    });
    const reloaded = new MockStore();
    expect(reloaded.getSnapshot()!.settings.info.name).toBe("Renamed Salon");
  });

  it("recovers gracefully from corrupted local data", () => {
    window.localStorage.setItem(STORAGE_KEY, "{not valid json!!!");
    const store = new MockStore();
    const db = store.getSnapshot();
    expect(db).not.toBeNull();
    expect(db!.services.length).toBeGreaterThan(0);
  });

  it("reseeds outdated schema versions instead of crashing", () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ schemaVersion: -1, stylists: [] })
    );
    const store = new MockStore();
    expect(store.getSnapshot()!.stylists.length).toBe(5);
  });

  it("reset discards user changes and rebuilds fresh demo data", () => {
    window.localStorage.clear();
    const store = new MockStore();
    store.mutate((db) => {
      db.clients = [];
      db.settings.info.name = "Changed";
    });
    expect(store.getSnapshot()!.clients).toHaveLength(0);

    store.reset();
    const db = store.getSnapshot()!;
    expect(db.clients.length).toBeGreaterThan(0);
    expect(db.settings.info.name).toBe("Salon727");

    // The reset state is also what a fresh page load would read back.
    const reloaded = new MockStore();
    expect(reloaded.getSnapshot()!.settings.info.name).toBe("Salon727");
  });
});
