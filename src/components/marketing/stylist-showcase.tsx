import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { STYLISTS } from "@/data/catalog";
import { Button } from "@/components/ui/button";
import { StylistAvatar } from "@/components/shared/stylist-avatar";

export function StylistShowcase() {
  return (
    <section className="border-y bg-card/60">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-24">
        <div className="mb-10 max-w-lg space-y-3">
          <p className="text-rose text-xs font-medium tracking-widest uppercase">
            The team
          </p>
          <h2 className="font-serif text-4xl font-semibold tracking-tight text-balance">
            Meet the artists behind the chair
          </h2>
          <p className="text-muted-foreground">
            Each stylist has their own booking link, specialties, and schedule
            — find your match and book directly with them.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {STYLISTS.map((stylist) => (
            <Link
              key={stylist.id}
              href={`/stylists/${stylist.slug}`}
              className="group bg-card hover:border-rose/40 focus-visible:ring-ring/50 flex flex-col items-center gap-3 rounded-xl border p-6 text-center shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-lifted focus-visible:ring-[3px] focus-visible:outline-none"
            >
              <StylistAvatar stylist={stylist} size="xl" />
              <div>
                <h3 className="font-serif text-lg font-semibold">
                  {stylist.name}
                </h3>
                <p className="text-rose text-sm">{stylist.title}</p>
              </div>
              <p className="text-muted-foreground line-clamp-2 text-xs">
                {stylist.specialties.slice(0, 3).join(" · ")}
              </p>
              <span className="text-rose mt-auto inline-flex items-center gap-1 text-sm font-medium opacity-0 transition-opacity group-hover:opacity-100">
                View profile
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>

        <div className="mt-8 text-center">
          <Button asChild variant="outline">
            <Link href="/stylists">
              See all stylists
              <ArrowRight data-icon="inline-end" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
