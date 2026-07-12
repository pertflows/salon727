import type { Database } from "@/types";
import { buildSeedDatabase, SCHEMA_VERSION } from "@/data/seed";

const STORAGE_KEY = "salon727.db.v1";

/**
 * Browser-persistent demo store.
 *
 * Holds the entire demo Database in memory, mirrors every mutation to
 * localStorage, and notifies subscribers (React via useSyncExternalStore).
 * The top-level object reference is replaced on each mutation so React can
 * detect changes cheaply.
 */
export class MockStore {
  private db: Database | null = null;
  private listeners = new Set<() => void>();

  constructor() {
    if (typeof window !== "undefined") {
      this.db = this.load();
    }
  }

  private load(): Database {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (this.isValidDatabase(parsed)) {
          return parsed;
        }
        // Corrupted or outdated schema — fall through to reseed.
        console.warn("[salon727] Stored demo data invalid or outdated; reseeding.");
      }
    } catch {
      console.warn("[salon727] Could not read stored demo data; reseeding.");
    }
    const seeded = buildSeedDatabase(new Date());
    this.persist(seeded);
    return seeded;
  }

  private isValidDatabase(value: unknown): value is Database {
    if (typeof value !== "object" || value === null) return false;
    const candidate = value as Partial<Database>;
    return (
      candidate.schemaVersion === SCHEMA_VERSION &&
      Array.isArray(candidate.stylists) &&
      Array.isArray(candidate.services) &&
      Array.isArray(candidate.clients) &&
      Array.isArray(candidate.appointments) &&
      Array.isArray(candidate.inventoryItems) &&
      Array.isArray(candidate.inventoryMovements) &&
      typeof candidate.settings === "object" &&
      candidate.settings !== null
    );
  }

  private persist(db: Database): void {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch (error) {
      console.warn("[salon727] Failed to persist demo data.", error);
    }
  }

  getSnapshot = (): Database | null => this.db;

  getServerSnapshot = (): Database | null => null;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  /** Apply a mutation to the database, persist it, and notify subscribers. */
  mutate(fn: (db: Database) => void): void {
    if (!this.db) return;
    fn(this.db);
    this.db = { ...this.db };
    this.persist(this.db);
    this.notify();
  }

  /** Discard all local changes and rebuild fresh demo data. */
  reset(): void {
    this.db = buildSeedDatabase(new Date());
    this.persist(this.db);
    this.notify();
  }

  private notify(): void {
    for (const listener of this.listeners) listener();
  }
}

let storeSingleton: MockStore | null = null;

export function getStore(): MockStore {
  if (!storeSingleton) {
    storeSingleton = new MockStore();
  }
  return storeSingleton;
}
