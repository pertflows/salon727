"use client";

import { PageHeader } from "@/components/dashboard/page-header";
import { SalonCalendar } from "@/components/calendar/calendar-view";

export default function CalendarPage() {
  return (
    <>
      <PageHeader
        title="Calendar"
        description="Day, week, month, and agenda views. Click an appointment for details, or an empty hour to book it."
      />
      <SalonCalendar />
    </>
  );
}
