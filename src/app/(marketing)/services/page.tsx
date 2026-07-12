import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Clock, Sparkles } from "lucide-react";

import { SERVICES, STYLISTS } from "@/data/catalog";
import { SERVICE_CATEGORIES } from "@/types";
import { formatCurrency, formatDuration } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Services & Pricing",
  description:
    "Explore Salon727's full service menu: color, balayage, highlights, cuts, blowouts, treatments, and event styling.",
};

export default function ServicesPage() {
  const categories = SERVICE_CATEGORIES.filter((category) =>
    SERVICES.some((s) => s.category === category && s.active)
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
      <div className="mb-12 max-w-2xl space-y-4">
        <p className="text-rose inline-flex items-center gap-2 text-xs font-medium tracking-widest uppercase">
          <Sparkles className="size-3.5" aria-hidden="true" />
          Service menu
        </p>
        <h1 className="font-serif text-5xl font-semibold tracking-tight text-balance">
          Services & pricing
        </h1>
        <p className="text-muted-foreground text-lg">
          Every appointment includes a consultation, and color services are
          quoted precisely before we begin. Not sure what to book? Start with a
          complimentary consultation.
        </p>
      </div>

      <div className="space-y-14">
        {categories.map((category) => (
          <section key={category} aria-labelledby={`category-${category}`}>
            <h2
              id={`category-${category}`}
              className="mb-6 font-serif text-3xl font-semibold tracking-tight"
            >
              {category}
            </h2>
            <div className="grid gap-4 md:grid-cols-2">
              {SERVICES.filter(
                (s) => s.category === category && s.active
              ).map((service) => {
                const stylistNames = STYLISTS.filter((st) =>
                  service.assignedStylistIds.includes(st.id)
                ).map((st) => st.name.split(" ")[0]);
                return (
                  <div
                    key={service.id}
                    className="bg-card flex flex-col gap-3 rounded-xl border p-6 shadow-soft"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <h3 className="font-serif text-xl font-semibold">
                        {service.name}
                      </h3>
                      <p className="shrink-0 text-lg font-medium">
                        {service.priceType === "starting-at" ? (
                          <span className="text-muted-foreground text-sm">
                            from{" "}
                          </span>
                        ) : null}
                        {service.price === 0
                          ? "Free"
                          : formatCurrency(service.price)}
                      </p>
                    </div>
                    <p className="text-muted-foreground text-sm leading-relaxed">
                      {service.description}
                    </p>
                    <div className="mt-auto flex flex-wrap items-center gap-2 pt-2">
                      <Badge variant="secondary">
                        <Clock aria-hidden="true" />
                        {formatDuration(service.durationMin)}
                      </Badge>
                      <Badge variant="muted">
                        with {stylistNames.join(", ")}
                      </Badge>
                    </div>
                    <Button asChild variant="outline" size="sm" className="mt-2 w-fit">
                      <Link href={`/book?service=${service.slug}`}>
                        Book this service
                        <ArrowRight data-icon="inline-end" />
                      </Link>
                    </Button>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
