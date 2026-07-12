import type { DataProvider } from "@/lib/data-provider/types";
import { MockDataProvider } from "@/lib/mock-provider/provider";
import { getStore } from "@/lib/mock-provider/store";

/**
 * Provider factory. The rest of the app calls getDataProvider() and never
 * imports a concrete implementation directly.
 *
 * To migrate to Supabase later: implement SupabaseDataProvider (see
 * src/lib/supabase-provider/) and switch it here — no UI changes required.
 */

let provider: DataProvider | null = null;

export function getDataProvider(): DataProvider {
  if (!provider) {
    provider = new MockDataProvider(getStore());
  }
  return provider;
}

export type { DataProvider } from "@/lib/data-provider/types";
