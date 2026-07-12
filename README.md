# Salon727

**A polished salon management & online booking platform demo** for Salon727, a premium hair salon in Long Island, NY. It pairs a customer-facing marketing site and booking flow with a full staff dashboard — calendar, appointments, clients, stylists, services, inventory, analytics, and settings — running entirely on realistic mock data persisted in the browser.

> **Demo Mode.** There is no backend or authentication yet. All data is seeded locally, relative to today's date, and every change you make persists in `localStorage` until you reset it. The architecture is deliberately structured so the mock data layer can be swapped for Supabase without rewriting the UI (see [Future Supabase migration](#future-supabase-migration-plan)).

---

## Features

### Customer-facing website
- Editorial marketing site: hero, featured services, stylist showcase, benefits, testimonials, hours & contact
- Full service menu with pricing, durations, and the stylists who offer each service
- Stylist profile pages with bios, specialties, per-stylist pricing, and weekly schedules
- **Online booking** at `/book` (choose service → stylist or "first available" → date & time → details → review → confirm)
- **Shareable per-stylist booking links** at `/book/[stylistSlug]` that pre-select the stylist and show only their services and real availability
- Polished confirmation screen with mock notification status and "Powered by Salon727"

### Real availability engine (not hard-coded time buttons)
- 15-minute scheduling grid (configurable in Settings)
- Respects each stylist's weekly schedule, breaks, special-date overrides, and time off
- Excludes conflicts with existing appointments **including cleanup/buffer time**
- Slots never run past the end of a working block
- Configurable minimum booking notice (default 2 h) and booking horizon (default 60 days)
- Salon-wide blocked dates (holidays), per-stylist service offering/price/duration overrides
- A 30-minute blowout genuinely produces more open slots than a 180-minute balayage

### Staff dashboard (`/dashboard`)
- **Demo role switcher** — Owner/Admin, Salon Manager, or any individual stylist; navigation, data scope, and actions change per role
- **Overview**: today's timeline, revenue & client metrics, utilization, no-show rate, low-stock count, next open slot, 14-day trend, revenue by stylist, popular services, live booking activity feed, owner onboarding checklist, quick actions (new appointment, add client, copy salon/stylist booking links, adjust inventory, block time)
- **Calendar**: day (column per stylist), week, month, and agenda views; filter by stylists, service, and status; stylist color coding; working-hours shading and time-off labels; click an appointment for details or an empty hour to book it
- **Appointments**: search + date/stylist/service/status filters, upcoming/past tabs, responsive table ↔ card views, detail drawer with the full lifecycle — Confirm → Check in → Start service → Complete (with inventory-deduction preview), plus reschedule, cancel, no-show, and internal staff notes
- **Clients**: searchable client book with visits/spend/no-show stats, profile drawer with appointment history, tags & VIP, allergies and care notes, book-again
- **Stylists**: cards with monthly appointments/revenue/utilization, weekly-schedule editor with breaks, time-off management, profile editor, copy booking link
- **Services**: menu management with categories, pricing, durations, buffers, stylist assignment, duplicate/archive/restore, and a warning when duration changes could affect future availability
- **Inventory**: stock levels with low-stock/out-of-stock alerts, restock/usage/damage adjustments, movement history, inventory value, suggested reorder quantities — and **automatic deductions when appointments complete** (idempotent; editing a completed appointment never deducts twice)
- **Analytics**: revenue/appointments over time, revenue by stylist & service, utilization, new vs. returning, cancellation & no-show rates, average ticket, booking sources, top clients, inventory usage cost — with Today / This week / This month / Last 30 / Last 90 ranges
- **Settings**: salon info, business hours, booking rules, cancellation policy & confirmation message, notification preferences with a sample reminder preview, salon closure dates, branding preview, and **Reset Demo Data**
- ⌘K command palette, mock notification center, Demo Mode indicator

## Technology stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router) + React 19 |
| Language | TypeScript (strict) |
| Styling | Tailwind CSS v4, hand-tuned shadcn/ui components (Radix primitives) |
| Icons | Lucide |
| Forms & validation | React Hook Form + Zod |
| Dates | date-fns (local date keys + minutes-since-midnight to avoid TZ bugs) |
| Charts | Recharts |
| Toasts | Sonner |
| Calendar | Custom-built day/week/month/agenda views (no paid licenses) |
| Persistence | Versioned `localStorage` store behind a provider abstraction |
| Testing | Vitest (jsdom for storage tests) |
| Fonts | Playfair Display + Inter, bundled locally via `next/font/local` (no external requests) |

## Local development

```bash
npm install
npm run dev        # http://localhost:3000

npm run lint       # ESLint
npm run typecheck  # tsc --noEmit
npm test           # Vitest (availability engine, inventory, persistence)
npm run build      # production build
```

No environment variables are required for the demo (see `.env.example` for future integrations).

## Demo routes

| Route | What it is |
| --- | --- |
| `/` | Marketing landing page |
| `/services` | Full service menu & pricing |
| `/stylists`, `/stylists/[slug]` | Team page & stylist profiles |
| `/book` | Salon-wide booking flow (service → stylist → time → details → review) |
| `/book/[stylistSlug]` | Stylist-specific booking link (e.g. `/book/mia-chen`) |
| `/book/confirmation`, `/book/[stylistSlug]/confirmation` | Booking confirmation |
| `/dashboard` | Staff overview |
| `/dashboard/calendar` | Day / week / month / agenda calendar |
| `/dashboard/appointments` | Appointment management |
| `/dashboard/clients` | Client book |
| `/dashboard/stylists` | Stylist management |
| `/dashboard/services` | Service & pricing management |
| `/dashboard/inventory` | Inventory & low-stock alerts |
| `/dashboard/analytics` | Business analytics |
| `/dashboard/settings` | Settings & demo-data reset |

### Demo roles

Use the **role selector in the dashboard top bar** to present different experiences:

- **Owner / Administrator** — everything, including Settings and the onboarding checklist
- **Salon Manager** — operations without Settings
- **Individual stylist** (any of the five) — personal overview, own calendar and appointments only

A demo walkthrough that lands well: book an appointment on the public site → watch it appear instantly on the dashboard calendar and activity feed → check the client in, start, and complete the service → see the inventory deduction preview and the analytics update.

## Architecture overview

```
src/
├── app/                    # App Router routes
│   ├── (marketing)/        #   public site + booking
│   └── dashboard/          #   staff application
├── components/
│   ├── ui/                 # design-system primitives (shadcn-style)
│   ├── marketing/          # hero, showcases, testimonials, header/footer
│   ├── booking/            # wizard, stepper, slot picker, confirmation
│   ├── calendar/           # time grid, month grid, lanes, calendar view
│   ├── appointments/       # list, drawer, form dialog
│   ├── clients/ stylists/ services/ inventory/  # feature modules
│   ├── dashboard/          # shell, metrics, charts, quick actions
│   └── shared/             # logo, avatars, empty states, confirm dialog
├── data/
│   ├── salon.ts            # ★ centralized salon info & default settings
│   ├── catalog.ts          # stylists, services, inventory, clients
│   └── seed.ts             # deterministic history generator (relative to today)
├── hooks/                  # useDatabase / useDataProvider / useDemoRole
├── lib/
│   ├── availability.ts     # pure slot-calculation engine (unit-tested)
│   ├── analytics.ts        # metrics derived from the appointment log
│   ├── inventory.ts        # deduction logic (idempotent, unit-tested)
│   ├── appointments.ts     # lifecycle transitions & display joins
│   ├── data-provider/      # DataProvider interface + factory
│   ├── mock-provider/      # localStorage-backed implementation
│   └── supabase-provider/  # documented placeholder for the real backend
└── types/                  # all domain types
```

**Key design decisions**

- **Provider abstraction.** UI components never touch `localStorage`. Reads go through `useDatabase()` (a `useSyncExternalStore` subscription); writes go through the `DataProvider` interface returned by `getDataProvider()`. Swapping in Supabase means implementing that interface — the methods are already async.
- **Pure business logic.** Availability, analytics, and inventory deduction are pure functions over plain data, imported by both the UI and the tests, and portable to a server runtime later.
- **Timezone-safe dates.** Calendar dates are `yyyy-MM-dd` strings and times are minutes-since-midnight; exact instants (timestamps) are ISO strings. No UTC/local drift in scheduling math.
- **Versioned persistence.** The store stamps a `schemaVersion`; corrupted or outdated data is detected and reseeded instead of crashing. Seed data is generated relative to "today" so the demo always looks current.

## Mock data

Seeding happens on first load (and on reset) in `src/data/seed.ts`:

- 5 stylists with distinct specialties, schedules (including lunch breaks and a part-timer), per-service price/duration overrides, and calendar colors
- 12 services across Color / Cuts / Styling / Treatments / Consultation with durations, buffers, and inventory usage mappings (e.g., balayage consumes lightener, developer, foils, gloves)
- 18 fictional clients with tags, allergies, and communication preferences
- ~12 weeks of past appointments and ~2 weeks of future bookings, deterministically generated around stylist schedules (completed / cancelled / no-show mix), plus seeded time off and a schedule override
- 15 inventory items with realistic stock levels — a few intentionally low or out of stock so the alerts have something to show
- Salon contact info is centralized in `src/data/salon.ts` (phone `(516) 555-0727`, `hello@salon727.com`, Long Island NY, `@salon727`) and editable at runtime in Dashboard → Settings

### Resetting demo data

**Dashboard → Settings → Reset Demo Data** (confirmation required) rebuilds everything fresh, dated around today. Equivalent: clear the `salon727.*` keys from `localStorage`.

## Future Supabase migration plan

1. Create a Supabase project; add the keys from `.env.example` to `.env.local`.
2. Create the schema below (SQL migrations) and enable RLS on every table.
3. Implement `SupabaseDataProvider` (skeleton and step-by-step notes in `src/lib/supabase-provider/index.ts`) against the existing `DataProvider` interface.
4. Swap the implementation in `src/lib/data-provider/index.ts` — no UI changes.
5. Replace `useDatabase()` reads with queries + Realtime subscriptions (or TanStack Query) per entity.
6. Move `createAppointment` into a Postgres function so conflict-check + insert are atomic under concurrency; maintain `inventory_items.quantity_on_hand` with a trigger on `inventory_movements`.
7. Add Supabase Auth; map `profiles` → `salon_members` roles onto what the demo role switcher does today.

### Proposed database schema

| Table | Purpose / key columns | Relationships |
| --- | --- | --- |
| `profiles` | Auth users: `id (uuid, = auth.uid())`, name, avatar | 1:1 with `auth.users` |
| `salons` | Tenant: name, contact info, booking rules (jsonb), blocked dates | — |
| `salon_members` | `salon_id`, `profile_id`, `role (owner/manager/stylist)` | joins profiles↔salons |
| `stylists` | `salon_id`, optional `profile_id`, slug, title, bio, colors, active | belongs to salon |
| `clients` | `salon_id`, contact info, preferences, allergies, tags | belongs to salon |
| `services` | `salon_id`, slug, category, duration_min, buffer_min, price, price_type, active | belongs to salon |
| `stylist_services` | `stylist_id`, `service_id`, offered, price_override, duration_override | m:n with overrides |
| `schedules` | `stylist_id`, weekday (0–6), blocks (jsonb array of {start,end} minutes) | weekly hours |
| `schedule_overrides` | `stylist_id`, date, type (off/custom), blocks | per-date exceptions |
| `time_off` | `stylist_id`, start_date, end_date, reason | vacations/blocks |
| `appointments` | `salon_id`, `client_id`, `stylist_id`, `service_id`, date, start_min, end_min, duration_min, buffer_min, price, status, source, notes, staff_notes, is_new_client, reminder_status, inventory_deducted, timestamps | core booking record |
| `appointment_status_history` | `appointment_id`, status, changed_by, at | audit trail |
| `inventory_items` | `salon_id`, sku, category, brand, vendor, unit, quantity_on_hand, reorder_level, target_stock_level, unit_cost, retail_price, location, active | belongs to salon |
| `inventory_movements` | `item_id`, type, quantity_change, note, `appointment_id?`, at | ledger; trigger updates item quantity |
| `service_inventory_usage` | `service_id`, `item_id`, quantity | drives auto-deduction |
| `notification_logs` | `salon_id`, `appointment_id?`, type, channel, to, status, message, at | confirmations/reminders |

**Row Level Security.** Every tenant table carries `salon_id`; policies allow access only where the requesting user has a matching `salon_members` row (owners/managers full access; stylists limited to their own schedule/time-off rows and appointments where `stylist_id` maps to their profile). Public booking pages read only `active` stylists/services through a restricted anon policy — and appointment *creation* from the public flow goes through a `security definer` RPC that validates the slot server-side rather than a direct table insert. `appointment_status_history`, `inventory_movements`, and `notification_logs` are insert-only for staff roles to preserve the audit trail.

## Future integrations

- **Supabase** — database, auth, realtime (plan above)
- **Stripe** — booking deposits and no-show fees at confirmation time
- **Sendblue or Twilio** — real SMS confirmations/reminders (replaces `notification_logs` mocks)
- **Resend** — transactional email confirmations
- **Google Calendar / Outlook** — two-way stylist calendar sync feeding `schedule_overrides`
- **QuickBooks** — revenue export
- **Product reorder notifications** — email/SMS when items cross reorder level, from `inventory_movements`

## Deployment

The app is a standard Next.js project with zero required env vars — Vercel-ready as-is:

```bash
npm i -g vercel
vercel          # preview
vercel --prod   # production
```

Or connect the GitHub repository in the Vercel dashboard (framework preset: Next.js; no configuration needed).

## Screenshots

_Screenshots could not be generated automatically in this environment. Suggested captures:_

| | |
| --- | --- |
| Landing page hero | `/` |
| Booking flow — time selection | `/book/mia-chen` |
| Dashboard overview | `/dashboard` |
| Calendar week view | `/dashboard/calendar` |
| Inventory low-stock alerts | `/dashboard/inventory` |
| Analytics | `/dashboard/analytics` |

---

Built as a pitch-ready demo — no real client data, no real messages sent, and clearly labeled Demo Mode throughout.
