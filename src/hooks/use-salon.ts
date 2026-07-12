"use client";

import { useSyncExternalStore } from "react";
import type { Database } from "@/types";
import { getDataProvider, type DataProvider } from "@/lib/data-provider";
import { getStore } from "@/lib/mock-provider/store";

/**
 * Reactive read access to the demo database.
 * Returns null during SSR / before hydration — render skeletons then.
 */
export function useDatabase(): Database | null {
  const store = getStore();
  return useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getServerSnapshot
  );
}

/** Write access. Stable singleton, safe to use in effects and handlers. */
export function useDataProvider(): DataProvider {
  return getDataProvider();
}
