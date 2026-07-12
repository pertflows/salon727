import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";

import { STYLISTS } from "@/data/catalog";
import { BookingWizard } from "@/components/booking/booking-wizard";
import { Skeleton } from "@/components/ui/skeleton";
import { StylistAvatar } from "@/components/shared/stylist-avatar";

export function generateStaticParams() {
  return STYLISTS.map((stylist) => ({ stylistSlug: stylist.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ stylistSlug: string }>;
}): Promise<Metadata> {
  const { stylistSlug } = await params;
  const stylist = STYLISTS.find((s) => s.slug === stylistSlug);
  return {
    title: stylist ? `Book with ${stylist.name}` : "Book an Appointment",
  };
}

export default async function BookWithStylistPage({
  params,
}: {
  params: Promise<{ stylistSlug: string }>;
}) {
  const { stylistSlug } = await params;
  const stylist = STYLISTS.find((s) => s.slug === stylistSlug);
  if (!stylist) notFound();

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 md:py-16">
      <div className="mb-10 flex items-center gap-5">
        <StylistAvatar stylist={stylist} size="xl" />
        <div className="space-y-1">
          <p className="text-rose text-xs font-medium tracking-widest uppercase">
            Personal booking link
          </p>
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
            Book with {stylist.name}
          </h1>
          <p className="text-muted-foreground text-sm">
            {stylist.title} · showing only {stylist.name.split(" ")[0]}’s
            services and live availability
          </p>
        </div>
      </div>
      <Suspense fallback={<Skeleton className="h-96 rounded-xl" />}>
        <BookingWizard lockedStylistSlug={stylistSlug} />
      </Suspense>
    </div>
  );
}
