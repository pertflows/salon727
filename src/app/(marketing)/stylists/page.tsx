import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarHeart } from "lucide-react";

import { SERVICES, STYLISTS } from "@/data/catalog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { StylistAvatar } from "@/components/shared/stylist-avatar";

export const metadata: Metadata = {
  title: "Our Stylists",
  description:
    "Meet the Salon727 team: color specialists, balayage artists, precision cutters, and event stylists.",
};

export default function StylistsPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
      <div className="mb-12 max-w-2xl space-y-4">
        <p className="text-rose text-xs font-medium tracking-widest uppercase">
          The team
        </p>
        <h1 className="font-serif text-5xl font-semibold tracking-tight text-balance">
          Meet our stylists
        </h1>
        <p className="text-muted-foreground text-lg">
          Five artists, five specialties, one standard: hair you love walking
          out with. Book directly with your favorite — each stylist has their
          own live booking link.
        </p>
      </div>

      <div className="space-y-6">
        {STYLISTS.map((stylist, index) => {
          const offered = SERVICES.filter((s) =>
            s.assignedStylistIds.includes(stylist.id)
          );
          return (
            <article
              key={stylist.id}
              className="bg-card grid gap-6 rounded-xl border p-6 shadow-soft md:grid-cols-[auto_1fr_auto] md:items-center md:p-8"
            >
              <StylistAvatar
                stylist={stylist}
                size="2xl"
                className={index % 2 === 1 ? "md:order-none" : undefined}
              />
              <div className="space-y-3">
                <div>
                  <h2 className="font-serif text-2xl font-semibold">
                    {stylist.name}
                  </h2>
                  <p className="text-rose font-medium">{stylist.title}</p>
                </div>
                <p className="text-muted-foreground max-w-2xl text-sm leading-relaxed">
                  {stylist.bio}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {stylist.specialties.map((specialty) => (
                    <Badge key={specialty} variant="secondary">
                      {specialty}
                    </Badge>
                  ))}
                </div>
                <p className="text-muted-foreground text-xs">
                  {offered.length} services offered · {stylist.instagram}
                </p>
              </div>
              <div className="flex flex-col gap-2 md:w-48">
                <Button asChild variant="rose">
                  <Link href={`/book/${stylist.slug}`}>
                    <CalendarHeart data-icon="inline-start" />
                    Book with {stylist.name.split(" ")[0]}
                  </Link>
                </Button>
                <Button asChild variant="outline">
                  <Link href={`/stylists/${stylist.slug}`}>
                    View profile
                    <ArrowRight data-icon="inline-end" />
                  </Link>
                </Button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
