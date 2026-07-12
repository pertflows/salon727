import type { Metadata } from "next";
import { Suspense } from "react";

import { BookingConfirmation } from "@/components/booking/confirmation";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Appointment Confirmed",
};

export default function StylistBookingConfirmationPage() {
  return (
    <div className="px-4 py-12 sm:px-6 md:py-16">
      <Suspense fallback={<Skeleton className="mx-auto h-96 max-w-lg rounded-xl" />}>
        <BookingConfirmation />
      </Suspense>
    </div>
  );
}
