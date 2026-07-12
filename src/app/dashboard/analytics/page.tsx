"use client";

import * as React from "react";
import {
  BarChart3,
  CalendarCheck,
  DollarSign,
  Percent,
  UserX,
} from "lucide-react";

import {
  getAnalytics,
  rangeForPreset,
  RANGE_PRESETS,
  type RangePreset,
} from "@/lib/analytics";
import { formatCurrency } from "@/lib/utils";
import { useDatabase } from "@/hooks/use-salon";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { PageHeader } from "@/components/dashboard/page-header";
import { MetricCard } from "@/components/dashboard/metric-card";
import {
  DonutChart,
  HorizontalBarChart,
  TrendChart,
  CHART_COLORS,
} from "@/components/dashboard/charts";

const SOURCE_LABELS: Record<string, string> = {
  online: "Online booking",
  phone: "Phone",
  "walk-in": "Walk-in",
  staff: "Front desk",
};

export default function AnalyticsPage() {
  const db = useDatabase();
  const [preset, setPreset] = React.useState<RangePreset>("this-month");

  if (!db) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-96 rounded-xl" />
      </div>
    );
  }

  const analytics = getAnalytics(db, rangeForPreset(preset));

  return (
    <>
      <PageHeader
        title="Analytics"
        description="Derived live from the appointment and inventory logs — updates with every booking."
        actions={
          <Select
            value={preset}
            onValueChange={(v) => setPreset(v as RangePreset)}
          >
            <SelectTrigger aria-label="Date range" className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {RANGE_PRESETS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />

      <div className="space-y-6">
        {/* Headline metrics */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            label="Revenue"
            value={formatCurrency(analytics.revenue)}
            hint={`${analytics.completedCount} completed appointments`}
            icon={DollarSign}
            tone="rose"
          />
          <MetricCard
            label="Average ticket"
            value={formatCurrency(analytics.averageTicket)}
            hint="Per completed appointment"
            icon={BarChart3}
            tone="gold"
          />
          <MetricCard
            label="Appointments"
            value={String(analytics.totalCount)}
            hint={`${analytics.newClientCount} from new clients`}
            icon={CalendarCheck}
            tone="sage"
          />
          <MetricCard
            label="Cancel / no-show"
            value={`${Math.round(analytics.cancellationRate * 100)}% / ${Math.round(analytics.noShowRate * 100)}%`}
            hint={`${analytics.cancelledCount} cancelled · ${analytics.noShowCount} no-shows`}
            icon={UserX}
            tone="charcoal"
          />
        </div>

        {/* Trends */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="font-serif text-lg">
                Revenue over time
              </CardTitle>
            </CardHeader>
            <CardContent>
              <TrendChart data={analytics.series} dataKey="revenue" isCurrency />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="font-serif text-lg">
                Appointments over time
              </CardTitle>
            </CardHeader>
            <CardContent>
              <TrendChart data={analytics.series} dataKey="appointments" />
            </CardContent>
          </Card>
        </div>

        {/* By stylist / service */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="font-serif text-lg">
                Revenue by stylist
              </CardTitle>
            </CardHeader>
            <CardContent>
              <HorizontalBarChart
                data={analytics.revenueByStylist.map((m) => ({
                  name: m.name.split(" ")[0]!,
                  value: m.revenue,
                }))}
                isCurrency
              />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="font-serif text-lg">
                Revenue by service
              </CardTitle>
            </CardHeader>
            <CardContent>
              <HorizontalBarChart
                data={analytics.revenueByService.slice(0, 7).map((m) => ({
                  name: m.name,
                  value: m.revenue,
                }))}
                isCurrency
              />
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Utilization */}
          <Card>
            <CardHeader>
              <CardTitle className="font-serif text-lg">
                Stylist utilization
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3.5">
              {analytics.utilization.map((entry) => (
                <div key={entry.stylistId}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span>{entry.name.split(" ")[0]}</span>
                    <span className="text-muted-foreground">
                      {Math.round(entry.utilization * 100)}%
                    </span>
                  </div>
                  <Progress
                    value={entry.utilization * 100}
                    aria-label={`${entry.name} utilization`}
                  />
                </div>
              ))}
              <p className="text-muted-foreground pt-1 text-xs">
                Booked service time vs. scheduled working hours.
              </p>
            </CardContent>
          </Card>

          {/* New vs returning */}
          <Card>
            <CardHeader>
              <CardTitle className="font-serif text-lg">
                New vs. returning
              </CardTitle>
            </CardHeader>
            <CardContent>
              <DonutChart
                data={[
                  { name: "Returning", value: analytics.returningClientCount },
                  { name: "New clients", value: analytics.newClientCount },
                ]}
              />
              <div className="mt-2 flex justify-center gap-4 text-xs">
                {["Returning", "New clients"].map((label, index) => (
                  <span key={label} className="flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className="size-2.5 rounded-full"
                      style={{ backgroundColor: CHART_COLORS[index] }}
                    />
                    {label}
                  </span>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Booking sources */}
          <Card>
            <CardHeader>
              <CardTitle className="font-serif text-lg">
                Booking source
              </CardTitle>
            </CardHeader>
            <CardContent>
              <DonutChart
                data={analytics.bookingSources.map((s) => ({
                  name: SOURCE_LABELS[s.source] ?? s.source,
                  value: s.count,
                }))}
              />
              <div className="mt-2 flex flex-wrap justify-center gap-3 text-xs">
                {analytics.bookingSources.map((s, index) => (
                  <span key={s.source} className="flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className="size-2.5 rounded-full"
                      style={{ backgroundColor: CHART_COLORS[index % CHART_COLORS.length] }}
                    />
                    {SOURCE_LABELS[s.source] ?? s.source} ({s.count})
                  </span>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Top clients */}
          <Card>
            <CardHeader>
              <CardTitle className="font-serif text-lg">Top clients</CardTitle>
            </CardHeader>
            <CardContent>
              {analytics.topClients.length === 0 ? (
                <p className="text-muted-foreground py-8 text-center text-sm">
                  No completed appointments in this range.
                </p>
              ) : (
                <ol className="space-y-2.5">
                  {analytics.topClients.map((client, index) => (
                    <li
                      key={client.id}
                      className="flex items-center justify-between gap-3 text-sm"
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span className="text-muted-foreground w-4 shrink-0 text-xs">
                          {index + 1}.
                        </span>
                        <span className="truncate font-medium">
                          {client.name}
                        </span>
                        <span className="text-muted-foreground shrink-0 text-xs">
                          {client.visits} visits
                        </span>
                      </span>
                      <span className="shrink-0 font-medium">
                        {formatCurrency(client.revenue)}
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>

          {/* Costs & rates */}
          <Card>
            <CardHeader>
              <CardTitle className="font-serif text-lg">
                Operating signals
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground flex items-center gap-2">
                  <Percent className="size-4" aria-hidden="true" />
                  Cancellation rate
                </span>
                <span className="font-medium">
                  {Math.round(analytics.cancellationRate * 100)}%
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground flex items-center gap-2">
                  <UserX className="size-4" aria-hidden="true" />
                  No-show rate
                </span>
                <span className="font-medium">
                  {Math.round(analytics.noShowRate * 100)}%
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground flex items-center gap-2">
                  <DollarSign className="size-4" aria-hidden="true" />
                  Inventory usage cost
                </span>
                <span className="font-medium">
                  {formatCurrency(analytics.inventoryUsageCost, true)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground flex items-center gap-2">
                  <BarChart3 className="size-4" aria-hidden="true" />
                  Bookings by service (top)
                </span>
                <span className="text-muted-foreground text-xs">
                  {analytics.revenueByService
                    .slice()
                    .sort((a, b) => b.count - a.count)[0]?.name ?? "—"}
                </span>
              </div>
              <p className="text-muted-foreground border-t pt-3 text-xs leading-relaxed">
                Inventory usage cost reflects products consumed by completed
                services and manual usage adjustments within the selected
                range, valued at unit cost.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
