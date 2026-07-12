"use client";

import * as React from "react";
import { CalendarX, Link2, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";

import type { Stylist } from "@/types";
import { getAnalytics, rangeForPreset } from "@/lib/analytics";
import { getEffectiveService } from "@/lib/availability";
import { copyBookingLink, stylistBookingUrl } from "@/lib/booking-links";
import { formatKeyShort, todayKey } from "@/lib/dates";
import { formatCurrency, formatTime } from "@/lib/utils";
import { useDatabase, useDataProvider } from "@/hooks/use-salon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/dashboard/page-header";
import { StylistAvatar } from "@/components/shared/stylist-avatar";
import { BlockTimeDialog } from "@/components/dashboard/block-time-dialog";
import { ScheduleEditorDialog } from "@/components/stylists/schedule-editor-dialog";
import { StylistProfileDialog } from "@/components/stylists/stylist-profile-dialog";

const WEEKDAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function StylistsAdminPage() {
  const db = useDatabase();
  const provider = useDataProvider();

  const [profileFor, setProfileFor] = React.useState<Stylist | null>(null);
  const [scheduleFor, setScheduleFor] = React.useState<Stylist | null>(null);
  const [blockFor, setBlockFor] = React.useState<string | null>(null);

  if (!db) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-5 lg:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-72 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  const month = getAnalytics(db, rangeForPreset("this-month"));
  const today = todayKey();

  return (
    <>
      <PageHeader
        title="Stylists"
        description="Profiles, schedules, service assignments, and personal booking links."
      />

      <div className="grid gap-5 lg:grid-cols-2">
        {db.stylists.map((stylist) => {
          const revenue = month.revenueByStylist.find((m) => m.id === stylist.id);
          const utilization = month.utilization.find(
            (u) => u.stylistId === stylist.id
          );
          const services = db.services.filter(
            (s) => getEffectiveService(stylist, s).offered
          );
          const overrides = stylist.serviceOverrides.filter(
            (o) => o.price !== undefined || o.durationMin !== undefined
          );
          const upcomingTimeOff = db.timeOff
            .filter((t) => t.stylistId === stylist.id && t.endDate >= today)
            .sort((a, b) => (a.startDate < b.startDate ? -1 : 1));

          return (
            <Card key={stylist.id} id={stylist.id}>
              <CardHeader className="flex-row items-start gap-4 space-y-0">
                <StylistAvatar stylist={stylist} size="lg" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-serif text-xl font-semibold">
                      {stylist.name}
                    </h2>
                    <Badge variant={stylist.active ? "sage" : "muted"}>
                      {stylist.active ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                  <p className="text-rose text-sm">{stylist.title}</p>
                  <p className="text-muted-foreground mt-0.5 truncate text-xs">
                    {stylistBookingUrl(stylist.slug).replace(/^https?:\/\//, "")}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={async () => {
                    await copyBookingLink(stylist.slug);
                    toast.success(
                      `${stylist.name.split(" ")[0]}'s booking link copied`
                    );
                  }}
                >
                  <Link2 data-icon="inline-start" />
                  Copy link
                </Button>
              </CardHeader>

              <CardContent className="space-y-4">
                {/* Stats */}
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="bg-secondary/60 rounded-lg px-2 py-2.5">
                    <p className="font-serif text-lg font-semibold">
                      {revenue?.count ?? 0}
                    </p>
                    <p className="text-muted-foreground text-[11px] tracking-wide uppercase">
                      Appts (month)
                    </p>
                  </div>
                  <div className="bg-secondary/60 rounded-lg px-2 py-2.5">
                    <p className="font-serif text-lg font-semibold">
                      {formatCurrency(revenue?.revenue ?? 0)}
                    </p>
                    <p className="text-muted-foreground text-[11px] tracking-wide uppercase">
                      Revenue
                    </p>
                  </div>
                  <div className="bg-secondary/60 rounded-lg px-2 py-2.5">
                    <p className="font-serif text-lg font-semibold">
                      {Math.round((utilization?.utilization ?? 0) * 100)}%
                    </p>
                    <p className="text-muted-foreground text-[11px] tracking-wide uppercase">
                      Utilization
                    </p>
                  </div>
                </div>
                <Progress
                  value={(utilization?.utilization ?? 0) * 100}
                  indicatorClassName="transition-all"
                  aria-label={`${stylist.name} utilization`}
                />

                {/* Weekly hours */}
                <div className="grid grid-cols-7 gap-1 text-center text-[10px]">
                  {WEEKDAY_SHORT.map((label, index) => {
                    const day = stylist.weeklySchedule[index]!;
                    return (
                      <div
                        key={label}
                        className={
                          day.enabled
                            ? "bg-sage-soft text-sage rounded-md py-1.5"
                            : "bg-muted text-muted-foreground rounded-md py-1.5"
                        }
                        title={
                          day.enabled
                            ? day.blocks
                                .map(
                                  (b) =>
                                    `${formatTime(b.start)}–${formatTime(b.end)}`
                                )
                                .join(", ")
                            : "Off"
                        }
                      >
                        <span className="block font-medium">{label}</span>
                        {day.enabled && day.blocks[0]
                          ? formatTime(day.blocks[0].start).replace(":00", "")
                          : "—"}
                      </div>
                    );
                  })}
                </div>

                {/* Services + overrides */}
                <div>
                  <p className="text-muted-foreground mb-1.5 text-xs font-medium tracking-wide uppercase">
                    {services.length} services
                    {overrides.length > 0
                      ? ` · ${overrides.length} custom price/duration`
                      : ""}
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {services.slice(0, 5).map((service) => (
                      <Badge key={service.id} variant="secondary">
                        {service.name}
                      </Badge>
                    ))}
                    {services.length > 5 ? (
                      <Badge variant="muted">+{services.length - 5} more</Badge>
                    ) : null}
                  </div>
                </div>

                {/* Time off */}
                {upcomingTimeOff.length > 0 ? (
                  <div>
                    <p className="text-muted-foreground mb-1.5 text-xs font-medium tracking-wide uppercase">
                      Upcoming time off
                    </p>
                    <ul className="space-y-1">
                      {upcomingTimeOff.map((timeOff) => (
                        <li
                          key={timeOff.id}
                          className="flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-xs"
                        >
                          <span>
                            {formatKeyShort(timeOff.startDate)}
                            {timeOff.endDate !== timeOff.startDate
                              ? ` – ${formatKeyShort(timeOff.endDate)}`
                              : ""}
                            {timeOff.reason ? (
                              <span className="text-muted-foreground">
                                {" "}
                                · {timeOff.reason}
                              </span>
                            ) : null}
                          </span>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label="Remove time off"
                            onClick={async () => {
                              await provider.removeTimeOff(timeOff.id);
                              toast.success("Time off removed");
                            }}
                          >
                            <Trash2 className="text-destructive size-3.5" />
                          </Button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                <Separator />

                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setProfileFor(stylist)}
                  >
                    <Pencil data-icon="inline-start" />
                    Edit profile
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setScheduleFor(stylist)}
                  >
                    Edit schedule
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setBlockFor(stylist.id)}
                  >
                    <CalendarX data-icon="inline-start" />
                    Time off
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {profileFor ? (
        <StylistProfileDialog
          open={!!profileFor}
          onOpenChange={(open) => !open && setProfileFor(null)}
          stylist={profileFor}
        />
      ) : null}
      {scheduleFor ? (
        <ScheduleEditorDialog
          open={!!scheduleFor}
          onOpenChange={(open) => !open && setScheduleFor(null)}
          stylist={scheduleFor}
        />
      ) : null}
      <BlockTimeDialog
        open={blockFor !== null}
        onOpenChange={(open) => !open && setBlockFor(null)}
        defaultStylistId={blockFor ?? undefined}
      />
    </>
  );
}
