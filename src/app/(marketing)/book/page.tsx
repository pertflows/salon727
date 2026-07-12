import type { Metadata } from "next";
import { Suspense } from "react";

import { BookingWizard } from "@/components/booking/booking-wizard";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Book an Appointment",
  description:
    "Book your next color, cut, blowout, or styling appointment at Salon727 in Long Island, NY.",
};

export default function BookPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 md:py-16">
      <div className="mb-10 max-w-xl space-y-3">
        <p className="text-rose text-xs font-medium tracking-widest uppercase">
          Online booking
        </p>
        <h1 className="font-serif text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
          Book your appointment
        </h1>
        <p className="text-muted-foreground">
          Pick a service, choose your stylist (or take the first opening), and
          lock in a time that works for you.
        </p>
      </div>
      <Suspense fallback={<Skeleton className="h-96 rounded-xl" />}>
        <BookingWizard />
      </Suspense>
    </div>
  );
}
