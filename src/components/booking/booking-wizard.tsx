"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck,
  Clock,
  Loader2,
  Scissors,
  Sparkles,
  Users,
} from "lucide-react";
import { toast } from "sonner";

import type { Service, Stylist } from "@/types";
import { getEffectiveService, hasConflict } from "@/lib/availability";
import { useDatabase, useDataProvider } from "@/hooks/use-salon";
import { cn, formatCurrency, formatDuration, formatTime } from "@/lib/utils";
import { formatKeyLong } from "@/lib/dates";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { StylistAvatar } from "@/components/shared/stylist-avatar";
import { Stepper, type StepDefinition } from "@/components/booking/stepper";
import { SlotPicker, type SelectedSlot } from "@/components/booking/slot-picker";
import {
  DetailsForm,
  type BookingDetails,
} from "@/components/booking/details-form";

type StylistChoice = "any" | string;

export function BookingWizard({
  lockedStylistSlug,
}: {
  lockedStylistSlug?: string;
}) {
  const db = useDatabase();

  if (!db) {
    return <WizardSkeleton />;
  }

  const lockedStylist = lockedStylistSlug
    ? (db.stylists.find((s) => s.slug === lockedStylistSlug) ?? null)
    : null;

  if (lockedStylistSlug && !lockedStylist) {
    return (
      <div className="py-12 text-center">
        <p className="font-serif text-2xl font-semibold">Stylist not found</p>
        <Button asChild variant="rose" className="mt-4">
          <Link href="/book">Book with the salon instead</Link>
        </Button>
      </div>
    );
  }

  return (
    <BookingWizardInner
      db={db}
      lockedStylist={lockedStylist}
      lockedStylistSlug={lockedStylistSlug}
    />
  );
}

function BookingWizardInner({
  db,
  lockedStylist,
  lockedStylistSlug,
}: {
  db: NonNullable<ReturnType<typeof useDatabase>>;
  lockedStylist: Stylist | null;
  lockedStylistSlug?: string;
}) {
  const provider = useDataProvider();
  const router = useRouter();
  const searchParams = useSearchParams();

  const steps = React.useMemo<StepDefinition[]>(() => {
    const base: StepDefinition[] = [{ id: "service", label: "Service" }];
    if (!lockedStylistSlug) base.push({ id: "stylist", label: "Stylist" });
    base.push(
      { id: "time", label: "Date & time" },
      { id: "details", label: "Your details" },
      { id: "review", label: "Review" }
    );
    return base;
  }, [lockedStylistSlug]);

  const [stepIndex, setStepIndex] = React.useState(0);
  // Preselect the service from ?service=<slug>; this component only mounts
  // once the database is available, so the initializer can resolve it.
  const [serviceId, setServiceId] = React.useState<string | null>(() => {
    const slug = searchParams.get("service");
    if (!slug) return null;
    return db.services.find((s) => s.slug === slug && s.active)?.id ?? null;
  });
  const [stylistChoice, setStylistChoice] = React.useState<StylistChoice>(
    "any"
  );
  const [slot, setSlot] = React.useState<SelectedSlot | null>(null);
  const [details, setDetails] = React.useState<BookingDetails | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const service = serviceId
    ? (db.services.find((s) => s.id === serviceId) ?? null)
    : null;

  const availableServices = db.services.filter((s) => {
    if (!s.active) return false;
    if (lockedStylist) return getEffectiveService(lockedStylist, s).offered;
    return db.stylists.some((st) => getEffectiveService(st, s).offered);
  });

  const offeringStylists = service
    ? db.stylists.filter((st) => getEffectiveService(st, service).offered)
    : [];

  const candidateStylists: Stylist[] = lockedStylist
    ? [lockedStylist]
    : stylistChoice === "any"
      ? offeringStylists
      : offeringStylists.filter((s) => s.id === stylistChoice);

  const stepId = steps[stepIndex]!.id;

  const goNext = () => setStepIndex((i) => Math.min(i + 1, steps.length - 1));
  const goBack = () => setStepIndex((i) => Math.max(i - 1, 0));

  const selectService = (next: Service) => {
    if (next.id !== serviceId) {
      setServiceId(next.id);
      setSlot(null);
      if (
        stylistChoice !== "any" &&
        !next.assignedStylistIds.includes(stylistChoice)
      ) {
        setStylistChoice("any");
      }
    }
    goNext();
  };

  const resolveStylistId = (): string | null => {
    if (!slot) return null;
    if (lockedStylist) return lockedStylist.id;
    if (stylistChoice !== "any") return stylistChoice;
    // "First available": pick the free stylist with the lightest day.
    const counts = new Map<string, number>();
    for (const a of db.appointments) {
      if (a.date === slot.date) {
        counts.set(a.stylistId, (counts.get(a.stylistId) ?? 0) + 1);
      }
    }
    return (
      [...slot.stylistIds].sort(
        (a, b) => (counts.get(a) ?? 0) - (counts.get(b) ?? 0)
      )[0] ?? null
    );
  };

  const confirmBooking = async () => {
    if (!service || !slot || !details) return;
    const stylistId = resolveStylistId();
    const stylist = db.stylists.find((s) => s.id === stylistId);
    if (!stylistId || !stylist) return;

    const effective = getEffectiveService(stylist, service);
    // Final conflict check in case another booking landed while reviewing.
    if (
      hasConflict(db.appointments, {
        stylistId,
        date: slot.date,
        startMin: slot.startMin,
        endMin: slot.startMin + effective.durationMin,
        bufferMin: effective.bufferMin,
      })
    ) {
      toast.error("That time was just taken. Please pick another slot.");
      setSlot(null);
      setStepIndex(steps.findIndex((s) => s.id === "time"));
      return;
    }

    setSubmitting(true);
    try {
      const appointment = await provider.createAppointment({
        stylistId,
        serviceId: service.id,
        date: slot.date,
        startMin: slot.startMin,
        source: "online",
        notes: details.notes || undefined,
        client: {
          kind: "details",
          firstName: details.firstName,
          lastName: details.lastName,
          email: details.email,
          phone: details.phone,
          isNewClient: details.clientType === "new",
          communicationPreference: details.preferredContact,
        },
      });
      const base = lockedStylistSlug ? `/book/${lockedStylistSlug}` : "/book";
      router.push(`${base}/confirmation?apt=${appointment.id}`);
    } catch {
      toast.error("Something went wrong creating the appointment.");
      setSubmitting(false);
    }
  };

  const reviewStylistId = stepId === "review" ? resolveStylistId() : null;
  const reviewStylist = reviewStylistId
    ? (db.stylists.find((s) => s.id === reviewStylistId) ?? null)
    : null;

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
      <div className="min-w-0 space-y-8">
        <Stepper
          steps={steps}
          currentIndex={stepIndex}
          onStepClick={(index) => setStepIndex(index)}
        />

        {stepId === "service" ? (
          <section aria-label="Choose a service" className="space-y-4">
            <StepHeading
              icon={Scissors}
              title="What can we do for you?"
              subtitle={
                lockedStylist
                  ? `Services offered by ${lockedStylist.name}`
                  : "Choose a service to see who offers it"
              }
            />
            <div className="grid gap-3 sm:grid-cols-2">
              {availableServices.map((s) => {
                const effective = lockedStylist
                  ? getEffectiveService(lockedStylist, s)
                  : null;
                const price = effective?.price ?? s.price;
                const duration = effective?.durationMin ?? s.durationMin;
                const isSelected = s.id === serviceId;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => selectService(s)}
                    aria-pressed={isSelected}
                    className={cn(
                      "bg-card flex flex-col gap-1.5 rounded-xl border p-4 text-left shadow-soft transition-all",
                      isSelected
                        ? "border-rose ring-rose/30 ring-2"
                        : "hover:border-rose/40 hover:-translate-y-px"
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span className="font-medium">{s.name}</span>
                      <span className="shrink-0 text-sm font-semibold">
                        {s.priceType === "starting-at" ? "from " : ""}
                        {price === 0 ? "Free" : formatCurrency(price)}
                      </span>
                    </div>
                    <span className="text-muted-foreground line-clamp-2 text-xs leading-relaxed">
                      {s.description}
                    </span>
                    <span className="text-muted-foreground mt-1 inline-flex items-center gap-1 text-xs">
                      <Clock className="size-3" aria-hidden="true" />
                      {formatDuration(duration)}
                      <Badge variant="secondary" className="ml-2">
                        {s.category}
                      </Badge>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        ) : null}

        {stepId === "stylist" && service ? (
          <section aria-label="Choose a stylist" className="space-y-4">
            <StepHeading
              icon={Users}
              title="Who would you like to see?"
              subtitle={`${offeringStylists.length} stylists offer ${service.name}`}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => {
                  setStylistChoice("any");
                  setSlot(null);
                  goNext();
                }}
                aria-pressed={stylistChoice === "any"}
                className={cn(
                  "bg-card flex items-center gap-4 rounded-xl border p-4 text-left shadow-soft transition-all",
                  stylistChoice === "any"
                    ? "border-rose ring-rose/30 ring-2"
                    : "hover:border-rose/40 hover:-translate-y-px"
                )}
              >
                <span className="bg-rose-soft text-rose flex size-14 items-center justify-center rounded-full">
                  <Sparkles className="size-6" aria-hidden="true" />
                </span>
                <span>
                  <span className="block font-medium">First available</span>
                  <span className="text-muted-foreground block text-xs">
                    See every opening across the team
                  </span>
                </span>
              </button>
              {offeringStylists.map((stylist) => {
                const effective = getEffectiveService(stylist, service);
                const isSelected = stylistChoice === stylist.id;
                return (
                  <button
                    key={stylist.id}
                    type="button"
                    onClick={() => {
                      setStylistChoice(stylist.id);
                      setSlot(null);
                      goNext();
                    }}
                    aria-pressed={isSelected}
                    className={cn(
                      "bg-card flex items-center gap-4 rounded-xl border p-4 text-left shadow-soft transition-all",
                      isSelected
                        ? "border-rose ring-rose/30 ring-2"
                        : "hover:border-rose/40 hover:-translate-y-px"
                    )}
                  >
                    <StylistAvatar stylist={stylist} size="lg" />
                    <span>
                      <span className="block font-medium">{stylist.name}</span>
                      <span className="text-rose block text-xs">
                        {stylist.title}
                      </span>
                      <span className="text-muted-foreground block text-xs">
                        {formatDuration(effective.durationMin)} ·{" "}
                        {effective.price === 0
                          ? "Free"
                          : formatCurrency(effective.price)}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        ) : null}

        {stepId === "time" && service ? (
          <section aria-label="Choose a date and time" className="space-y-4">
            <StepHeading
              icon={CalendarCheck}
              title="Pick a date & time"
              subtitle={
                candidateStylists.length === 1
                  ? `${candidateStylists[0]!.name}'s live availability`
                  : "Combined availability across the team"
              }
            />
            <SlotPicker
              db={db}
              service={service}
              stylists={candidateStylists}
              value={slot}
              onSelect={setSlot}
            />
            <div className="flex justify-between pt-2">
              <Button type="button" variant="ghost" onClick={goBack}>
                <ArrowLeft data-icon="inline-start" />
                Back
              </Button>
              <Button
                type="button"
                variant="rose"
                disabled={!slot}
                onClick={goNext}
              >
                Continue
                <ArrowRight data-icon="inline-end" />
              </Button>
            </div>
          </section>
        ) : null}

        {stepId === "details" ? (
          <section aria-label="Your details" className="space-y-4">
            <StepHeading
              icon={Users}
              title="Tell us about you"
              subtitle="We’ll use this to confirm your appointment"
            />
            <DetailsForm
              defaultValues={details ?? undefined}
              onBack={goBack}
              onSubmit={(values) => {
                setDetails(values);
                goNext();
              }}
            />
          </section>
        ) : null}

        {stepId === "review" && service && slot && details ? (
          <section aria-label="Review your appointment" className="space-y-5">
            <StepHeading
              icon={CalendarCheck}
              title="Everything look right?"
              subtitle="Confirm to lock in your appointment"
            />
            <div className="bg-card space-y-4 rounded-xl border p-6 shadow-soft">
              <ReviewRow label="Service" value={service.name} />
              <ReviewRow
                label="Stylist"
                value={reviewStylist ? reviewStylist.name : "First available"}
              />
              <ReviewRow label="Date" value={formatKeyLong(slot.date)} />
              <ReviewRow
                label="Time"
                value={`${formatTime(slot.startMin)} · ${formatDuration(
                  reviewStylist
                    ? getEffectiveService(reviewStylist, service).durationMin
                    : service.durationMin
                )}`}
              />
              <ReviewRow
                label="Guest"
                value={`${details.firstName} ${details.lastName}`}
              />
              <ReviewRow label="Contact" value={`${details.email} · ${details.phone}`} />
              {details.notes ? (
                <ReviewRow label="Notes" value={details.notes} />
              ) : null}
              <Separator />
              <div className="flex items-baseline justify-between">
                <span className="text-muted-foreground text-sm">
                  {service.priceType === "starting-at"
                    ? "Estimated total (final quote at the salon)"
                    : "Total"}
                </span>
                <span className="font-serif text-2xl font-semibold">
                  {(() => {
                    const price = reviewStylist
                      ? getEffectiveService(reviewStylist, service).price
                      : service.price;
                    return price === 0 ? "Free" : formatCurrency(price);
                  })()}
                </span>
              </div>
            </div>
            <p className="text-muted-foreground text-xs leading-relaxed">
              {db.settings.bookingRules.cancellationPolicy}
            </p>
            <div className="flex justify-between">
              <Button type="button" variant="ghost" onClick={goBack}>
                <ArrowLeft data-icon="inline-start" />
                Back
              </Button>
              <Button
                type="button"
                variant="rose"
                size="lg"
                disabled={submitting}
                onClick={confirmBooking}
              >
                {submitting ? (
                  <Loader2 className="animate-spin" data-icon="inline-start" />
                ) : null}
                Confirm appointment
              </Button>
            </div>
          </section>
        ) : null}
      </div>

      {/* Sticky booking summary */}
      <aside className="hidden lg:block">
        <div className="sticky top-24 space-y-4">
          <div className="bg-card rounded-xl border p-5 shadow-soft">
            <h2 className="mb-4 font-serif text-lg font-semibold">
              Your appointment
            </h2>
            <dl className="space-y-3 text-sm">
              <SummaryRow
                label="Stylist"
                value={
                  lockedStylist
                    ? lockedStylist.name
                    : stylistChoice === "any"
                      ? service
                        ? "First available"
                        : "—"
                      : (offeringStylists.find((s) => s.id === stylistChoice)
                          ?.name ?? "—")
                }
              />
              <SummaryRow label="Service" value={service?.name ?? "—"} />
              <SummaryRow
                label="When"
                value={
                  slot
                    ? `${formatKeyLong(slot.date)} · ${formatTime(slot.startMin)}`
                    : "—"
                }
              />
            </dl>
          </div>
          <p className="text-muted-foreground px-1 text-xs leading-relaxed">
            Times shown are live openings based on stylist schedules, existing
            appointments, and service duration — updated as you change options.
          </p>
        </div>
      </aside>
    </div>
  );
}

function StepHeading({
  icon: Icon,
  title,
  subtitle,
}: {
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean | "true" }>;
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <span className="bg-rose-soft text-rose flex size-10 shrink-0 items-center justify-center rounded-lg">
        <Icon className="size-5" aria-hidden />
      </span>
      <div>
        <h2 className="font-serif text-2xl font-semibold">{title}</h2>
        {subtitle ? (
          <p className="text-muted-foreground text-sm">{subtitle}</p>
        ) : null}
      </div>
    </div>
  );
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-6 text-sm">
      <span className="text-muted-foreground shrink-0">{label}</span>
      <span className="text-right font-medium">{value}</span>
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-muted-foreground text-xs tracking-wide uppercase">
        {label}
      </dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}

function WizardSkeleton() {
  return (
    <div className="space-y-8">
      <Skeleton className="h-8 w-full" />
      <div className="grid gap-3 sm:grid-cols-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-28 rounded-xl" />
        ))}
      </div>
    </div>
  );
}
