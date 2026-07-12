import Link from "next/link";
import { ArrowRight, AtSign, Mail, MapPin, Phone } from "lucide-react";

import { Button } from "@/components/ui/button";
import { SALON_INFO, SALON_HOURS } from "@/data/salon";
import { formatTime } from "@/lib/utils";

const WEEKDAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function ContactCta() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-24">
      <div className="bg-primary text-primary-foreground relative overflow-hidden rounded-2xl px-6 py-12 md:px-12 md:py-16">
        <div
          aria-hidden="true"
          className="bg-rose/25 pointer-events-none absolute -top-20 right-0 size-72 rounded-full blur-3xl"
        />
        <div className="relative grid gap-10 md:grid-cols-[1.2fr_0.8fr] md:items-center">
          <div className="space-y-5">
            <h2 className="font-serif text-4xl font-semibold tracking-tight text-balance md:text-5xl">
              Your next great hair day is one click away
            </h2>
            <p className="text-primary-foreground/70 max-w-md">
              Book online in under a minute, or reach out and we’ll match you
              with the right stylist for your hair goals.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg" variant="rose">
                <Link href="/book">
                  Book an appointment
                  <ArrowRight data-icon="inline-end" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-primary-foreground/25 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
              >
                <a href={`tel:${SALON_INFO.phone.replace(/\D/g, "")}`}>
                  <Phone data-icon="inline-start" />
                  {SALON_INFO.phone}
                </a>
              </Button>
            </div>
            <ul className="text-primary-foreground/70 flex flex-wrap gap-x-6 gap-y-2 pt-2 text-sm">
              <li className="inline-flex items-center gap-2">
                <MapPin className="size-4" aria-hidden="true" />
                {SALON_INFO.location}
              </li>
              <li className="inline-flex items-center gap-2">
                <Mail className="size-4" aria-hidden="true" />
                {SALON_INFO.email}
              </li>
              <li className="inline-flex items-center gap-2">
                <AtSign className="size-4" aria-hidden="true" />
                {SALON_INFO.instagram}
              </li>
            </ul>
          </div>
          <div className="bg-primary-foreground/5 border-primary-foreground/15 rounded-xl border p-6">
            <h3 className="mb-4 font-serif text-lg font-semibold">
              Salon hours
            </h3>
            <dl className="space-y-2 text-sm">
              {WEEKDAY_SHORT.map((day, index) => {
                const schedule = SALON_HOURS[index]!;
                return (
                  <div key={day} className="flex justify-between gap-4">
                    <dt className="text-primary-foreground/60">{day}</dt>
                    <dd className="font-medium">
                      {schedule.enabled && schedule.blocks.length > 0
                        ? `${formatTime(schedule.blocks[0]!.start)} – ${formatTime(schedule.blocks[schedule.blocks.length - 1]!.end)}`
                        : "Closed"}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}
