/**
 * Placeholder for the future Supabase implementation of DataProvider.
 *
 * When the Supabase project exists:
 *
 * 1. `npm install @supabase/supabase-js`
 * 2. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to
 *    `.env.local` (see `.env.example`).
 * 3. Create the schema described in README.md ("Proposed database schema").
 * 4. Implement each DataProvider method here against Supabase:
 *    - Reads become `select()` queries (RLS scopes rows to the salon).
 *    - `createAppointment` should be a Postgres function (RPC) so the
 *      conflict check + insert happen atomically.
 *    - `getAvailableSlots` can stay client-side (it only needs schedules +
 *      appointments) or move to an edge function for privacy.
 *    - `adjustStock` should insert an inventory_movements row and let a
 *      trigger maintain inventory_items.quantity_on_hand.
 * 5. Swap the implementation in src/lib/data-provider/index.ts.
 *
 * Reactive reads: replace useDatabase() selectors with Supabase queries +
 * `postgres_changes` realtime subscriptions, or a client cache like
 * TanStack Query keyed by the same entity names.
 */
import type { DataProvider } from "@/lib/data-provider/types";

export class SupabaseDataProvider {
  constructor() {
    throw new Error(
      "SupabaseDataProvider is not implemented yet. See src/lib/supabase-provider/index.ts for the migration guide."
    );
  }
}

// Compile-time reminder of the contract the future class must satisfy:
export type FutureSupabaseProvider = DataProvider;
