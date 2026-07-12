import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarHeart, Clock, AtSign } from "lucide-react";

import { SERVICES, STYLISTS } from "@/data/catalog";
import { getEffectiveService } from "@/lib/availability";
import { formatCurrency, formatDuration, formatTime } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { StylistAvatar } from "@/components/shared/stylist-avatar";

const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export function generateStaticParams() {
  return STYLISTS.map((stylist) => ({ slug: stylist.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const stylist = STYLISTS.find((s) => s.slug === slug);
  if (!stylist) return { title: "Stylist not found" };
  return {
    title: `${stylist.name} — ${stylist.title}`,
    description: stylist.bio,
  };
}

export default async function StylistProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const stylist = STYLISTS.find((s) => s.slug === slug);
  if (!stylist) notFound();

  const services = SERVICES.filter((service) => {
    const effective = getEffectiveService(stylist, service);
    return effective.offered;
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 md:py-20">
      <Button asChild variant="ghost" size="sm" className="mb-8 -ml-2">
        <Link href="/stylists">
          <ArrowLeft data-icon="inline-start" />
          All stylists
        </Link>
      </Button>

      <div className="grid gap-10 md:grid-cols-[auto_1fr] md:items-start">
        <div className="flex flex-col items-center gap-4 text-center md:sticky md:top-24">
          <StylistAvatar stylist={stylist} size="2xl" />
          <div>
            <h1 className="font-serif text-3xl font-semibold">{stylist.name}</h1>
            <p className="text-rose font-medium">{stylist.title}</p>
          </div>
          <p className="text-muted-foreground inline-flex items-center gap-1.5 text-sm">
            <AtSign className="size-4" aria-hidden="true" />
            {stylist.instagram}
          </p>
          <Button asChild variant="rose" size="lg" className="w-full">
            <Link href={`/book/${stylist.slug}`}>
              <CalendarHeart data-icon="inline-start" />
              Book with {stylist.name.split(" ")[0]}
            </Link>
          </Button>
        </div>

        <div className="space-y-10">
          <section>
            <h2 className="mb-3 font-serif text-2xl font-semibold">About</h2>
            <p className="text-muted-foreground leading-relaxed">{stylist.bio}</p>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {stylist.specialties.map((specialty) => (
                <Badge key={specialty} variant="rose">
                  {specialty}
                </Badge>
              ))}
            </div>
          </section>

          <section>
            <h2 className="mb-4 font-serif text-2xl font-semibold">
              Services with {stylist.name.split(" ")[0]}
            </h2>
            <ul className="divide-y rounded-xl border bg-card shadow-soft">
              {services.map((service) => {
                const effective = getEffectiveService(stylist, service);
                return (
                  <li
                    key={service.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
                  >
                    <div>
                      <p className="font-medium">{service.name}</p>
                      <p className="text-muted-foreground inline-flex items-center gap-1.5 text-sm">
                        <Clock className="size-3.5" aria-hidden="true" />
                        {formatDuration(effective.durationMin)}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <p className="font-medium">
                        {service.priceType === "starting-at" ? (
                          <span className="text-muted-foreground text-sm">
                            from{" "}
                          </span>
                        ) : null}
                        {effective.price === 0
                          ? "Free"
                          : formatCurrency(effective.price)}
                      </p>
                      <Button asChild size="sm" variant="outline">
                        <Link
                          href={`/book/${stylist.slug}?service=${service.slug}`}
                        >
                          Book
                        </Link>
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          <section>
            <h2 className="mb-4 font-serif text-2xl font-semibold">
              Weekly schedule
            </h2>
            <dl className="grid gap-2 rounded-xl border bg-card p-5 text-sm shadow-soft sm:grid-cols-2">
              {WEEKDAYS.map((day, index) => {
                const schedule = stylist.weeklySchedule[index]!;
                return (
                  <div
                    key={day}
                    className="flex justify-between gap-4 border-b pb-2 last:border-0 sm:odd:border-0 sm:odd:pb-0 sm:even:border-0 sm:even:pb-0"
                  >
                    <dt className="text-muted-foreground">{day}</dt>
                    <dd className="text-right font-medium">
                      {schedule.enabled && schedule.blocks.length > 0
                        ? schedule.blocks
                            .map(
                              (block) =>
                                `${formatTime(block.start)} – ${formatTime(block.end)}`
                            )
                            .join(", ")
                        : "Off"}
                    </dd>
                  </div>
                );
              })}
            </dl>
            <p className="text-muted-foreground mt-3 text-xs">
              Live availability — including time off and existing bookings — is
              shown when you pick a date during booking.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
