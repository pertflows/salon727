"use client";

import * as React from "react";
import { BellRing, CalendarOff, Paintbrush, RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";

import type { SalonInfo, WeeklySchedule } from "@/types";
import { formatKeyLong } from "@/lib/dates";
import { formatTime } from "@/lib/utils";
import { useDatabase, useDataProvider } from "@/hooks/use-salon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader } from "@/components/dashboard/page-header";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Logo } from "@/components/shared/logo";

const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

/** 7:00 AM – 9:00 PM in 30-minute steps. */
const TIME_OPTIONS = Array.from({ length: (21 - 7) * 2 + 1 }, (_, i) => 420 + i * 30);

export default function SettingsPage() {
  const db = useDatabase();

  if (!db) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-96 rounded-xl" />
      </div>
    );
  }

  // Keyed by seededAt so a demo-data reset remounts the form with fresh drafts.
  return <SettingsForm key={db.seededAt} db={db} />;
}

function SettingsForm({ db }: { db: NonNullable<ReturnType<typeof useDatabase>> }) {
  const provider = useDataProvider();

  const [info, setInfo] = React.useState<SalonInfo>({ ...db.settings.info });
  const [hours, setHours] = React.useState<WeeklySchedule>(() =>
    structuredClone(db.settings.hours)
  );
  const [rules, setRules] = React.useState(() => ({
    ...db.settings.bookingRules,
  }));
  const [blockDateDraft, setBlockDateDraft] = React.useState("");
  const [resetOpen, setResetOpen] = React.useState(false);

  const notifications = db.settings.notifications;

  return (
    <>
      <PageHeader
        title="Settings"
        description="Salon profile, hours, booking rules, notifications, and demo data."
      />

      <div className="grid gap-6 xl:grid-cols-2">
        {/* Salon information */}
        <Card>
          <CardHeader>
            <CardTitle className="font-serif text-lg">Salon information</CardTitle>
            <CardDescription>
              Shown on the public website, booking pages, and confirmations.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="set-name">Salon name</Label>
                <Input
                  id="set-name"
                  value={info.name}
                  onChange={(e) => setInfo({ ...info, name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="set-phone">Phone</Label>
                <Input
                  id="set-phone"
                  value={info.phone}
                  onChange={(e) => setInfo({ ...info, phone: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="set-email">Email</Label>
                <Input
                  id="set-email"
                  type="email"
                  value={info.email}
                  onChange={(e) => setInfo({ ...info, email: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="set-location">Location</Label>
                <Input
                  id="set-location"
                  value={info.location}
                  onChange={(e) => setInfo({ ...info, location: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="set-instagram">Instagram</Label>
                <Input
                  id="set-instagram"
                  value={info.instagram}
                  onChange={(e) =>
                    setInfo({ ...info, instagram: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="set-tagline">Tagline</Label>
                <Input
                  id="set-tagline"
                  value={info.tagline}
                  onChange={(e) => setInfo({ ...info, tagline: e.target.value })}
                />
              </div>
            </div>
            <Button
              variant="rose"
              size="sm"
              onClick={async () => {
                await provider.updateSettings({ info });
                toast.success("Salon information saved");
              }}
            >
              Save information
            </Button>
          </CardContent>
        </Card>

        {/* Business hours */}
        <Card>
          <CardHeader>
            <CardTitle className="font-serif text-lg">Business hours</CardTitle>
            <CardDescription>
              Salon-wide opening hours. Individual stylist schedules are managed
              on the Stylists page.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              {WEEKDAYS.map((label, index) => {
                const day = hours[index]!;
                const block = day.blocks[0] ?? { start: 540, end: 1020 };
                return (
                  <div
                    key={label}
                    className="flex flex-wrap items-center gap-2 rounded-md border px-3 py-2 text-sm"
                  >
                    <label className="flex w-28 items-center gap-2 font-medium">
                      <Switch
                        checked={day.enabled}
                        onCheckedChange={(checked) =>
                          setHours(
                            hours.map((d, i) =>
                              i === index
                                ? { enabled: checked, blocks: [block] }
                                : d
                            )
                          )
                        }
                        aria-label={`Open on ${label}`}
                      />
                      {label.slice(0, 3)}
                    </label>
                    {day.enabled ? (
                      <>
                        <Select
                          value={String(block.start)}
                          onValueChange={(v) =>
                            setHours(
                              hours.map((d, i) =>
                                i === index
                                  ? {
                                      ...d,
                                      blocks: [{ ...block, start: Number(v) }],
                                    }
                                  : d
                              )
                            )
                          }
                        >
                          <SelectTrigger size="sm" className="w-28" aria-label={`${label} opening time`}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {TIME_OPTIONS.map((m) => (
                              <SelectItem key={m} value={String(m)}>
                                {formatTime(m)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <span className="text-muted-foreground">to</span>
                        <Select
                          value={String(block.end)}
                          onValueChange={(v) =>
                            setHours(
                              hours.map((d, i) =>
                                i === index
                                  ? {
                                      ...d,
                                      blocks: [{ ...block, end: Number(v) }],
                                    }
                                  : d
                              )
                            )
                          }
                        >
                          <SelectTrigger size="sm" className="w-28" aria-label={`${label} closing time`}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {TIME_OPTIONS.map((m) => (
                              <SelectItem key={m} value={String(m)}>
                                {formatTime(m)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </>
                    ) : (
                      <span className="text-muted-foreground">Closed</span>
                    )}
                  </div>
                );
              })}
            </div>
            <Button
              variant="rose"
              size="sm"
              onClick={async () => {
                await provider.updateSettings({ hours });
                toast.success("Business hours saved");
              }}
            >
              Save hours
            </Button>
          </CardContent>
        </Card>

        {/* Booking rules */}
        <Card>
          <CardHeader>
            <CardTitle className="font-serif text-lg">Booking rules</CardTitle>
            <CardDescription>
              These rules drive the availability engine for every booking link.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="rule-notice">Minimum notice</Label>
                <Select
                  value={String(rules.minNoticeMin)}
                  onValueChange={(v) =>
                    setRules({ ...rules, minNoticeMin: Number(v) })
                  }
                >
                  <SelectTrigger id="rule-notice" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[0, 60, 120, 240, 480, 1440].map((minutes) => (
                      <SelectItem key={minutes} value={String(minutes)}>
                        {minutes === 0
                          ? "None"
                          : minutes < 1440
                            ? `${minutes / 60} hour${minutes > 60 ? "s" : ""}`
                            : "24 hours"}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="rule-horizon">Booking horizon (days)</Label>
                <Input
                  id="rule-horizon"
                  type="number"
                  min={1}
                  max={365}
                  value={rules.horizonDays}
                  onChange={(e) =>
                    setRules({ ...rules, horizonDays: Number(e.target.value) })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="rule-increment">Time-slot increment</Label>
                <Select
                  value={String(rules.slotIncrementMin)}
                  onValueChange={(v) =>
                    setRules({ ...rules, slotIncrementMin: Number(v) })
                  }
                >
                  <SelectTrigger id="rule-increment" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[15, 30, 60].map((minutes) => (
                      <SelectItem key={minutes} value={String(minutes)}>
                        {minutes} minutes
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="rule-buffer">Default buffer (min)</Label>
                <Input
                  id="rule-buffer"
                  type="number"
                  min={0}
                  max={60}
                  value={rules.defaultBufferMin}
                  onChange={(e) =>
                    setRules({
                      ...rules,
                      defaultBufferMin: Number(e.target.value),
                    })
                  }
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="rule-policy">Cancellation policy</Label>
              <Textarea
                id="rule-policy"
                rows={3}
                value={rules.cancellationPolicy}
                onChange={(e) =>
                  setRules({ ...rules, cancellationPolicy: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="rule-confirmation">
                Booking confirmation message
              </Label>
              <Textarea
                id="rule-confirmation"
                rows={2}
                value={rules.confirmationMessage}
                onChange={(e) =>
                  setRules({ ...rules, confirmationMessage: e.target.value })
                }
              />
            </div>
            <Button
              variant="rose"
              size="sm"
              onClick={async () => {
                await provider.updateSettings({ bookingRules: rules });
                toast.success("Booking rules saved", {
                  description:
                    "Availability recalculates immediately with the new rules.",
                });
              }}
            >
              Save booking rules
            </Button>
          </CardContent>
        </Card>

        <div className="space-y-6">
          {/* Notifications */}
          <Card>
            <CardHeader>
              <CardTitle className="font-serif text-lg">Notifications</CardTitle>
              <CardDescription>
                Mock notifications only — no real email or SMS is sent in the
                demo.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {(
                [
                  ["emailConfirmations", "Email booking confirmations"],
                  ["smsReminders", "SMS appointment reminders"],
                  ["lowStockAlerts", "Low-stock inventory alerts"],
                ] as const
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="flex items-center justify-between gap-3 rounded-md border px-3 py-2.5 text-sm font-medium"
                >
                  {label}
                  <Switch
                    checked={notifications[key]}
                    onCheckedChange={async (checked) => {
                      await provider.updateSettings({
                        notifications: { ...notifications, [key]: checked },
                      });
                      toast.success(
                        `${label} ${checked ? "enabled" : "disabled"}`
                      );
                    }}
                  />
                </label>
              ))}
              <div className="flex items-center justify-between gap-3 rounded-md border px-3 py-2.5 text-sm">
                <span className="font-medium">Reminder timing</span>
                <Select
                  value={String(notifications.reminderHoursBefore)}
                  onValueChange={async (v) => {
                    await provider.updateSettings({
                      notifications: {
                        ...notifications,
                        reminderHoursBefore: Number(v),
                      },
                    });
                    toast.success("Reminder timing saved");
                  }}
                >
                  <SelectTrigger size="sm" aria-label="Reminder timing">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[2, 4, 24, 48].map((h) => (
                      <SelectItem key={h} value={String(h)}>
                        {h} hours before
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  toast(
                    `Reminder: your appointment at ${info.name} is tomorrow!`,
                    {
                      description: `Hi Emily — see you at 2:00 PM for your Gloss & Toner with Sofia. Reply C to confirm. (Sample ${notifications.smsReminders ? "SMS" : "email"} preview)`,
                      icon: <BellRing className="size-4" />,
                    }
                  )
                }
              >
                <BellRing data-icon="inline-start" />
                Preview a sample reminder
              </Button>
            </CardContent>
          </Card>

          {/* Blocked dates */}
          <Card>
            <CardHeader>
              <CardTitle className="font-serif text-lg">
                Salon closures
              </CardTitle>
              <CardDescription>
                Blocked dates are removed from every booking link (holidays,
                renovations, training days).
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <form
                className="flex gap-2"
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!blockDateDraft) return;
                  if (db.settings.blockedDates.includes(blockDateDraft)) {
                    toast.error("That date is already blocked.");
                    return;
                  }
                  await provider.updateSettings({
                    blockedDates: [
                      ...db.settings.blockedDates,
                      blockDateDraft,
                    ].sort(),
                  });
                  setBlockDateDraft("");
                  toast.success("Date blocked for the whole salon");
                }}
              >
                <Input
                  type="date"
                  value={blockDateDraft}
                  onChange={(e) => setBlockDateDraft(e.target.value)}
                  aria-label="Date to block"
                  className="w-44"
                />
                <Button type="submit" variant="secondary" size="sm" disabled={!blockDateDraft}>
                  <CalendarOff data-icon="inline-start" />
                  Block date
                </Button>
              </form>
              {db.settings.blockedDates.length === 0 ? (
                <p className="text-muted-foreground text-sm">
                  No blocked dates.
                </p>
              ) : (
                <ul className="space-y-1.5">
                  {db.settings.blockedDates.map((date) => (
                    <li
                      key={date}
                      className="flex items-center justify-between gap-2 rounded-md border px-3 py-1.5 text-sm"
                    >
                      {formatKeyLong(date)}
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Unblock ${date}`}
                        onClick={async () => {
                          await provider.updateSettings({
                            blockedDates: db.settings.blockedDates.filter(
                              (d) => d !== date
                            ),
                          });
                          toast.success("Date unblocked");
                        }}
                      >
                        <Trash2 className="text-destructive size-3.5" />
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {/* Branding preview */}
          <Card>
            <CardHeader>
              <CardTitle className="font-serif text-lg">Branding</CardTitle>
              <CardDescription>
                The Salon727 design system used across the site and dashboard.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <Logo />
                <Badge variant="gold">
                  <Paintbrush aria-hidden="true" />
                  Warm ivory · Dusty rose · Champagne
                </Badge>
              </div>
              <div className="flex gap-2">
                {[
                  ["Ivory", "#faf7f2"],
                  ["Charcoal", "#2a2724"],
                  ["Rose", "#b76e79"],
                  ["Champagne", "#bd9a54"],
                  ["Sage", "#8a9b8e"],
                ].map(([name, hex]) => (
                  <div key={name} className="text-center">
                    <span
                      aria-hidden="true"
                      className="block size-9 rounded-full border"
                      style={{ backgroundColor: hex }}
                    />
                    <span className="text-muted-foreground mt-1 block text-[10px]">
                      {name}
                    </span>
                  </div>
                ))}
              </div>
              <p className="font-serif text-xl">
                Playfair Display for headings
              </p>
              <p className="text-muted-foreground text-sm">
                Inter for interface text — both bundled locally via next/font.
              </p>
            </CardContent>
          </Card>

          {/* Demo data management */}
          <Card className="border-destructive/30">
            <CardHeader>
              <CardTitle className="font-serif text-lg">
                Demo data management
              </CardTitle>
              <CardDescription>
                All demo data lives in your browser&apos;s local storage.
                Resetting rebuilds the salon with fresh sample data dated
                around today.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="destructive" onClick={() => setResetOpen(true)}>
                <RotateCcw data-icon="inline-start" />
                Reset demo data
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={resetOpen}
        onOpenChange={setResetOpen}
        title="Reset all demo data?"
        description="Every appointment, client, inventory change, and setting you've modified will be replaced with fresh sample data. This cannot be undone."
        confirmLabel="Reset demo data"
        destructive
        onConfirm={async () => {
          await provider.resetDemoData();
          toast.success("Demo data reset", {
            description: "The salon has been reseeded with fresh sample data.",
          });
        }}
      />
    </>
  );
}
