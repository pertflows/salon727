"use client";

import * as React from "react";
import Link from "next/link";
import {
  CalendarClock,
  CalendarDays,
  DollarSign,
  PackageOpen,
  Repeat,
  Sparkles,
  UserPlus,
  UserX,
} from "lucide-react";

import { getAnalytics, rangeForPreset } from "@/lib/analytics";
import { joinAppointment, sortByStart } from "@/lib/appointments";
import { getSlotsForStylists, getEffectiveService } from "@/lib/availability";
import { isLowStock, isOutOfStock } from "@/lib/inventory";
import { addDaysToKey, formatKeyShort, minutesOfDay, todayKey } from "@/lib/dates";
import { formatCurrency, formatTime } from "@/lib/utils";
import { useDatabase } from "@/hooks/use-salon";
import { useDemoRole } from "@/hooks/use-demo-role";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/dashboard/page-header";
import { MetricCard } from "@/components/dashboard/metric-card";
import { TrendChart, HorizontalBarChart } from "@/components/dashboard/charts";
import { QuickActions } from "@/components/dashboard/quick-actions";
import { OnboardingChecklist } from "@/components/dashboard/onboarding-checklist";
import { TodayTimeline } from "@/components/dashboard/today-timeline";
import { ActivityFeed } from "@/components/dashboard/activity-feed";
import { AppointmentDrawer } from "@/components/appointments/appointment-drawer";
import { roleLabel } from "@/components/dashboard/role-switcher";

export default function DashboardOverviewPage() {
  const db = useDatabase();
  const { role } = useDemoRole();
  const [selectedId, setSelectedId] = React.useState<string | null>(null);

  if (!db) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-72" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-80 rounded-xl" />
      </div>
    );
  }

  const now = new Date();
  const today = todayKey(now);
  const stylistId = role.kind === "stylist" ? role.stylistId : null;
  const stylist = stylistId
    ? db.stylists.find((s) => s.id === stylistId)
    : undefined;

  // Scope appointments by role
  const scoped = stylistId
    ? db.appointments.filter((a) => a.stylistId === stylistId)
    : db.appointments;

  const todays = scoped
    .filter((a) => a.date === today)
    .sort(sortByStart)
    .map((a) => joinAppointment(db, a));

  const upcoming = scoped.filter(
    (a) =>
      a.date > today && (a.status === "confirmed" || a.status === "requested")
  );

  const todayRevenue = todays
    .filter((v) =>
      ["completed", "in-service", "checked-in", "confirmed"].includes(
        v.appointment.status
      )
    )
    .reduce((sum, v) => sum + v.appointment.price, 0);

  const month = getAnalytics(db, rangeForPreset("this-month", now));
  const last30 = getAnalytics(db, rangeForPreset("last-30", now));

  const newClientsThisMonth = month.newClientCount;

  const returningRate =
    last30.totalCount > 0
      ? last30.returningClientCount / last30.totalCount
      : 0;

  const lowStockItems = db.inventoryItems.filter(
    (i) => i.active && (isLowStock(i) || isOutOfStock(i))
  );

  const avgUtilization =
    last30.utilization.length > 0
      ? last30.utilization.reduce((sum, u) => sum + u.utilization, 0) /
        last30.utilization.filter((u) => u.availableMin > 0).length
      : 0;

  // Next available opening (shortest active service, whole team or own column)
  const nextAvailable = (() => {
    const shortService = [...db.services]
      .filter((s) => s.active && s.durationMin >= 30)
      .sort((a, b) => a.durationMin - b.durationMin)[0];
    if (!shortService) return null;
    const stylists = (stylist ? [stylist] : db.stylists).filter(
      (st) => getEffectiveService(st, shortService).offered
    );
    for (let i = 0; i <= 14; i++) {
      const date = addDaysToKey(today, i);
      const slots = getSlotsForStylists(stylists, {
        service: shortService,
        date,
        appointments: db.appointments,
        timeOff: db.timeOff,
        scheduleOverrides: db.scheduleOverrides,
        rules: db.settings.bookingRules,
        blockedDates: db.settings.blockedDates,
        now,
      });
      if (slots.length > 0) {
        const slot = slots[0]!;
        const who = db.stylists.find((s) => s.id === slot.stylistIds[0]);
        return { date, startMin: slot.startMin, stylist: who, service: shortService };
      }
    }
    return null;
  })();

  // 14-day appointment trend
  const trendRange = { start: addDaysToKey(today, -13), end: today };
  const trend = getAnalytics(db, trendRange).series;

  const recentActivity = [...scoped]
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
    .slice(0, 6)
    .map((a) => joinAppointment(db, a));

  const revenueByStylistData = month.revenueByStylist
    .filter((m) => m.revenue > 0)
    .map((m) => ({ name: m.name.split(" ")[0]!, value: m.revenue }));

  const popularServices = last30.revenueByService
    .slice()
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  return (
    <>
      <PageHeader
        title={
          stylist
            ? `Good ${now.getHours() < 12 ? "morning" : now.getHours() < 17 ? "afternoon" : "evening"}, ${stylist.name.split(" ")[0]}`
            : "Salon overview"
        }
        description={
          stylist
            ? "Your day at a glance."
            : `Viewing as ${roleLabel(role)} · ${formatKeyShort(today)}`
        }
      />

      <div className="space-y-6">
        {role.kind === "owner" ? <OnboardingChecklist /> : null}

        {/* Primary metrics */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            label="Today's appointments"
            value={String(todays.length)}
            hint={`${upcoming.length} upcoming after today`}
            icon={CalendarDays}
            tone="rose"
          />
          <MetricCard
            label="Est. revenue today"
            value={formatCurrency(todayRevenue)}
            hint="Booked & completed services"
            icon={DollarSign}
            tone="gold"
          />
          <MetricCard
            label="Revenue this month"
            value={formatCurrency(month.revenue)}
            hint={`${month.completedCount} completed appointments`}
            icon={Sparkles}
            tone="sage"
          />
          <MetricCard
            label="New clients this month"
            value={String(newClientsThisMonth)}
            hint={`${db.clients.length} total in the book`}
            icon={UserPlus}
            tone="charcoal"
          />
        </div>

        {/* Secondary metrics */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            label="Returning client rate"
            value={`${Math.round(returningRate * 100)}%`}
            hint="Last 30 days"
            icon={Repeat}
            tone="sage"
          />
          <MetricCard
            label="Team utilization"
            value={`${Math.round(avgUtilization * 100)}%`}
            hint="Booked vs. available hours, 30 days"
            icon={CalendarClock}
            tone="rose"
          />
          <MetricCard
            label="No-show rate"
            value={`${Math.round(last30.noShowRate * 100)}%`}
            hint={`${last30.noShowCount} in the last 30 days`}
            icon={UserX}
            tone="charcoal"
          />
          <MetricCard
            label="Low-stock items"
            value={String(lowStockItems.length)}
            hint={
              lowStockItems.length > 0
                ? lowStockItems
                    .slice(0, 2)
                    .map((i) => i.name.split(" ").slice(0, 2).join(" "))
                    .join(", ")
                : "All supplies healthy"
            }
            icon={PackageOpen}
            tone="gold"
          />
        </div>

        {/* Main grid */}
        <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
          <div className="min-w-0 space-y-6">
            <TodayTimeline
              views={todays}
              onSelect={setSelectedId}
              nowMin={minutesOfDay(now)}
            />
            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="font-serif text-lg">
                    Appointments — last 14 days
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <TrendChart data={trend} dataKey="appointments" height={220} />
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="font-serif text-lg">
                    Revenue by stylist — this month
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {revenueByStylistData.length > 0 ? (
                    <HorizontalBarChart
                      data={revenueByStylistData}
                      isCurrency
                      height={220}
                    />
                  ) : (
                    <p className="text-muted-foreground py-12 text-center text-sm">
                      No completed revenue yet this month
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>

          <div className="space-y-6">
            <QuickActions stylistId={stylistId ?? undefined} />

            <Card>
              <CardHeader>
                <CardTitle className="font-serif text-lg">
                  Next open slot
                </CardTitle>
              </CardHeader>
              <CardContent>
                {nextAvailable ? (
                  <div className="space-y-1 text-sm">
                    <p className="font-medium">
                      {nextAvailable.date === today
                        ? "Today"
                        : formatKeyShort(nextAvailable.date)}{" "}
                      at {formatTime(nextAvailable.startMin)}
                    </p>
                    <p className="text-muted-foreground">
                      {nextAvailable.stylist?.name ?? "Any stylist"} ·{" "}
                      {nextAvailable.service.name}
                    </p>
                    <Button
                      asChild
                      size="sm"
                      variant="secondary"
                      className="mt-2"
                    >
                      <Link href="/dashboard/appointments?new=1">
                        Book it for a client
                      </Link>
                    </Button>
                  </div>
                ) : (
                  <p className="text-muted-foreground text-sm">
                    Fully booked for the next two weeks 🎉
                  </p>
                )}
              </CardContent>
            </Card>

            <ActivityFeed views={recentActivity} />

            {!stylist ? (
              <Card>
                <CardHeader>
                  <CardTitle className="font-serif text-lg">
                    Popular services — 30 days
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2.5 text-sm">
                    {popularServices.map((service, index) => (
                      <li
                        key={service.id}
                        className="flex items-center justify-between gap-3"
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <span className="text-muted-foreground w-4 shrink-0 text-xs">
                            {index + 1}.
                          </span>
                          <span className="truncate">{service.name}</span>
                        </span>
                        <span className="text-muted-foreground shrink-0 text-xs">
                          {service.count} bookings
                        </span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ) : null}
          </div>
        </div>
      </div>

      <AppointmentDrawer
        appointmentId={selectedId}
        onOpenChange={(open) => !open && setSelectedId(null)}
      />
    </>
  );
}
