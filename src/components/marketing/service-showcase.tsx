import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";

import { SERVICES } from "@/data/catalog";
import { formatCurrency, formatDuration } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const FEATURED_SLUGS = [
  "balayage",
  "single-process-color",
  "womens-haircut",
  "blowout",
  "full-highlights",
  "updo-event-styling",
];

export function ServiceShowcase() {
  const featured = FEATURED_SLUGS.map((slug) =>
    SERVICES.find((s) => s.slug === slug)
  ).filter((s) => s !== undefined);

  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-24">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-lg space-y-3">
          <p className="text-rose text-xs font-medium tracking-widest uppercase">
            Services
          </p>
          <h2 className="font-serif text-4xl font-semibold tracking-tight text-balance">
            Signature services, tailored to your hair
          </h2>
        </div>
        <Button asChild variant="link" className="text-rose">
          <Link href="/services">
            View the full menu
            <ArrowRight data-icon="inline-end" />
          </Link>
        </Button>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {featured.map((service) => (
          <Link
            key={service.id}
            href={`/book?service=${service.slug}`}
            className="group bg-card hover:border-rose/40 focus-visible:ring-ring/50 relative flex flex-col gap-3 rounded-xl border p-6 shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-lifted focus-visible:ring-[3px] focus-visible:outline-none"
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-serif text-xl font-semibold">
                {service.name}
              </h3>
              <Badge variant="rose">{service.category}</Badge>
            </div>
            <p className="text-muted-foreground line-clamp-2 text-sm leading-relaxed">
              {service.description}
            </p>
            <div className="mt-auto flex items-center justify-between pt-2">
              <span className="text-muted-foreground inline-flex items-center gap-1.5 text-sm">
                <Clock className="size-3.5" aria-hidden="true" />
                {formatDuration(service.durationMin)}
              </span>
              <span className="font-medium">
                {service.priceType === "starting-at" ? "From " : ""}
                {service.price === 0
                  ? "Complimentary"
                  : formatCurrency(service.price)}
              </span>
            </div>
            <span className="text-rose inline-flex items-center gap-1 text-sm font-medium opacity-0 transition-opacity group-hover:opacity-100">
              Book this service
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
