"use client";

import * as React from "react";
import { toast } from "sonner";

import type { DaySchedule, Stylist, WeeklySchedule } from "@/types";
import { formatTime } from "@/lib/utils";
import { useDataProvider } from "@/hooks/use-salon";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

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

function TimeSelect({
  value,
  onChange,
  label,
}: {
  value: number;
  onChange: (minutes: number) => void;
  label: string;
}) {
  return (
    <Select value={String(value)} onValueChange={(v) => onChange(Number(v))}>
      <SelectTrigger size="sm" aria-label={label} className="w-28">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {TIME_OPTIONS.map((minutes) => (
          <SelectItem key={minutes} value={String(minutes)}>
            {formatTime(minutes)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/**
 * Weekly availability editor. Each day supports a working period and an
 * optional break (two work blocks). The booking engine consumes this
 * schedule directly.
 */
export function ScheduleEditorDialog({
  open,
  onOpenChange,
  stylist,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  stylist: Stylist;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open ? (
        <ScheduleEditorDialogBody
          key={stylist.id}
          onOpenChange={onOpenChange}
          stylist={stylist}
        />
      ) : null}
    </Dialog>
  );
}

/** Mounted fresh each open so the draft initializer copies the schedule. */
function ScheduleEditorDialogBody({
  onOpenChange,
  stylist,
}: {
  onOpenChange: (open: boolean) => void;
  stylist: Stylist;
}) {
  const provider = useDataProvider();
  const [draft, setDraft] = React.useState<WeeklySchedule>(() =>
    structuredClone(stylist.weeklySchedule)
  );

  const updateDay = (index: number, day: DaySchedule) => {
    setDraft((current) => current.map((d, i) => (i === index ? day : d)));
  };

  const handleSave = async () => {
    // Normalize: drop invalid blocks (end <= start).
    const cleaned = draft.map((day) => ({
      enabled: day.enabled && day.blocks.some((b) => b.end > b.start),
      blocks: day.blocks.filter((b) => b.end > b.start),
    }));
    await provider.setStylistSchedule(stylist.id, cleaned);
    toast.success("Schedule updated", {
      description: "Online booking availability reflects the new hours immediately.",
    });
    onOpenChange(false);
  };

  return (
    <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{stylist.name} — weekly schedule</DialogTitle>
          <DialogDescription>
            Set working hours and breaks. Changes apply to future bookings
            right away; existing appointments are untouched.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          {WEEKDAYS.map((label, index) => {
            const day = draft[index]!;
            const work = day.blocks[0] ?? { start: 540, end: 1020 };
            const hasBreak = day.blocks.length > 1;
            // With a break, blocks are [morning, afternoon]; break spans between.
            const breakStart = hasBreak ? day.blocks[0]!.end : 780;
            const breakEnd = hasBreak ? day.blocks[1]!.start : 825;
            const dayEnd = hasBreak ? day.blocks[1]!.end : work.end;

            const rebuild = (input: {
              enabled?: boolean;
              start?: number;
              end?: number;
              withBreak?: boolean;
              breakStart?: number;
              breakEnd?: number;
            }) => {
              const enabled = input.enabled ?? day.enabled;
              const start = input.start ?? work.start;
              const end = input.end ?? dayEnd;
              const useBreak = input.withBreak ?? hasBreak;
              const bStart = input.breakStart ?? breakStart;
              const bEnd = input.breakEnd ?? breakEnd;
              const blocks =
                useBreak && bStart > start && bEnd < end && bEnd > bStart
                  ? [
                      { start, end: bStart },
                      { start: bEnd, end },
                    ]
                  : [{ start, end }];
              updateDay(index, { enabled, blocks });
            };

            return (
              <div
                key={label}
                className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border px-3 py-2.5"
              >
                <label className="flex w-28 items-center gap-2 text-sm font-medium">
                  <Switch
                    checked={day.enabled}
                    onCheckedChange={(checked) => rebuild({ enabled: checked })}
                    aria-label={`Working on ${label}`}
                  />
                  {label}
                </label>
                {day.enabled ? (
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <TimeSelect
                      value={work.start}
                      onChange={(v) => rebuild({ start: v })}
                      label={`${label} start time`}
                    />
                    <span className="text-muted-foreground">to</span>
                    <TimeSelect
                      value={dayEnd}
                      onChange={(v) => rebuild({ end: v })}
                      label={`${label} end time`}
                    />
                    <label className="ml-1 flex items-center gap-1.5 text-xs">
                      <Switch
                        checked={hasBreak}
                        onCheckedChange={(checked) =>
                          rebuild({ withBreak: checked })
                        }
                        aria-label={`Break on ${label}`}
                      />
                      Break
                    </label>
                    {hasBreak ? (
                      <>
                        <TimeSelect
                          value={breakStart}
                          onChange={(v) => rebuild({ breakStart: v })}
                          label={`${label} break start`}
                        />
                        <span className="text-muted-foreground">–</span>
                        <TimeSelect
                          value={breakEnd}
                          onChange={(v) => rebuild({ breakEnd: v })}
                          label={`${label} break end`}
                        />
                      </>
                    ) : null}
                  </div>
                ) : (
                  <span className="text-muted-foreground text-sm">Day off</span>
                )}
              </div>
            );
          })}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button variant="rose" onClick={handleSave}>
            Save schedule
          </Button>
        </DialogFooter>
    </DialogContent>
  );
}
