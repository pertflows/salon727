"use client";

import * as React from "react";

import type { AppointmentView } from "@/lib/appointments";
import type { WorkBlock } from "@/types";
import { clientFullName } from "@/lib/clients";
import { cn, formatTime } from "@/lib/utils";
import { assignLanes } from "@/components/calendar/lanes";

export const GRID_START_MIN = 8 * 60;
export const GRID_END_MIN = 20 * 60;
const GRID_SPAN = GRID_END_MIN - GRID_START_MIN;
/** Pixel height per minute. 12h day => 864px tall grid. */
const PX_PER_MIN = 1.2;

export interface TimeGridColumn {
  key: string;
  header: React.ReactNode;
  events: AppointmentView[];
  /** Working periods; the rest of the column is shaded as unavailable. */
  workBlocks: WorkBlock[];
  /** Shown instead of events when the column is fully off (time off). */
  offLabel?: string;
  /** Used when clicking an empty hour to prefill the new-appointment dialog. */
  stylistId?: string;
}

function pct(minutes: number): string {
  return `${((minutes - GRID_START_MIN) / GRID_SPAN) * 100}%`;
}

function heightPct(duration: number): string {
  return `${(duration / GRID_SPAN) * 100}%`;
}

/**
 * Day/week time grid with positioned events, working-hour shading,
 * overlap lanes, and click-to-create empty slots.
 */
export function TimeGrid({
  columns,
  onEventClick,
  onSlotClick,
  date,
}: {
  columns: TimeGridColumn[];
  onEventClick: (appointmentId: string) => void;
  onSlotClick?: (input: {
    columnKey: string;
    stylistId?: string;
    startMin: number;
  }) => void;
  /** Date key(s) represented — used only for accessibility labels. */
  date?: string;
}) {
  const hours = Array.from(
    { length: (GRID_END_MIN - GRID_START_MIN) / 60 },
    (_, i) => GRID_START_MIN + i * 60
  );

  return (
    <div className="bg-card overflow-x-auto rounded-xl border shadow-soft">
      <div
        className="grid min-w-[640px]"
        style={{
          gridTemplateColumns: `56px repeat(${columns.length}, minmax(120px, 1fr))`,
        }}
      >
        {/* Header row */}
        <div className="border-b" />
        {columns.map((column) => (
          <div
            key={column.key}
            className="border-b border-l px-2 py-2.5 text-center text-sm font-medium"
          >
            {column.header}
          </div>
        ))}

        {/* Time gutter */}
        <div
          className="relative"
          style={{ height: GRID_SPAN * PX_PER_MIN }}
          aria-hidden="true"
        >
          {hours.map((h) => (
            <span
              key={h}
              className="text-muted-foreground absolute right-2 -translate-y-1/2 text-[11px]"
              style={{ top: pct(h) }}
            >
              {formatTime(h)}
            </span>
          ))}
        </div>

        {/* Columns */}
        {columns.map((column) => {
          const laned = assignLanes(
            column.events,
            (v) => v.appointment.startMin,
            (v) => v.appointment.endMin
          );
          return (
            <div
              key={column.key}
              className="relative border-l"
              style={{ height: GRID_SPAN * PX_PER_MIN }}
            >
              {/* Non-working shading */}
              <NonWorkingShade blocks={column.workBlocks} />

              {/* Hour lines + click targets */}
              {hours.map((h) => (
                <button
                  key={h}
                  type="button"
                  disabled={!onSlotClick}
                  onClick={() =>
                    onSlotClick?.({
                      columnKey: column.key,
                      stylistId: column.stylistId,
                      startMin: h,
                    })
                  }
                  aria-label={`New appointment at ${formatTime(h)}${date ? ` on ${date}` : ""}`}
                  className={cn(
                    "absolute right-0 left-0 border-t border-dashed border-border/70",
                    onSlotClick &&
                      "hover:bg-rose-soft/40 focus-visible:bg-rose-soft/60 cursor-pointer transition-colors focus-visible:outline-none"
                  )}
                  style={{ top: pct(h), height: heightPct(60) }}
                  tabIndex={onSlotClick ? 0 : -1}
                />
              ))}

              {/* Time-off label */}
              {column.offLabel ? (
                <div className="text-muted-foreground absolute inset-x-2 top-1/3 z-10 text-center text-xs font-medium">
                  {column.offLabel}
                </div>
              ) : null}

              {/* Events */}
              {laned.map(({ item, lane, laneCount }) => {
                const { appointment, client, service, stylist } = item;
                const start = Math.max(appointment.startMin, GRID_START_MIN);
                const end = Math.min(appointment.endMin, GRID_END_MIN);
                if (end <= GRID_START_MIN || start >= GRID_END_MIN) return null;
                const color = stylist?.calendarColor ?? "#b76e79";
                const muted =
                  appointment.status === "cancelled" ||
                  appointment.status === "no-show";
                return (
                  <button
                    key={appointment.id}
                    type="button"
                    onClick={() => onEventClick(appointment.id)}
                    className={cn(
                      "absolute z-10 flex flex-col overflow-hidden rounded-md border-l-[3px] px-1.5 py-1 text-left text-[11px] leading-tight shadow-xs transition-transform hover:z-20 hover:scale-[1.02] focus-visible:z-20 focus-visible:outline-2 focus-visible:outline-offset-1",
                      muted && "opacity-45 line-through"
                    )}
                    style={{
                      top: pct(start),
                      height: `calc(${heightPct(end - start)} - 2px)`,
                      left: `calc(${(lane / laneCount) * 100}% + 2px)`,
                      width: `calc(${100 / laneCount}% - 4px)`,
                      backgroundColor: `${color}1f`,
                      borderLeftColor: color,
                      outlineColor: color,
                    }}
                    aria-label={`${formatTime(appointment.startMin)} ${service?.name ?? ""} with ${client ? clientFullName(client) : "client"}`}
                  >
                    <span className="truncate font-semibold">
                      {formatTime(appointment.startMin)} ·{" "}
                      {client ? clientFullName(client) : "Client"}
                    </span>
                    <span className="text-muted-foreground truncate">
                      {service?.name}
                      {stylist ? ` · ${stylist.name.split(" ")[0]}` : ""}
                    </span>
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function NonWorkingShade({ blocks }: { blocks: WorkBlock[] }) {
  // Compute the gaps between working blocks (plus edges) and shade them.
  const gaps: Array<{ start: number; end: number }> = [];
  let cursor = GRID_START_MIN;
  const sorted = [...blocks].sort((a, b) => a.start - b.start);
  for (const block of sorted) {
    if (block.start > cursor) gaps.push({ start: cursor, end: block.start });
    cursor = Math.max(cursor, block.end);
  }
  if (cursor < GRID_END_MIN) gaps.push({ start: cursor, end: GRID_END_MIN });

  return (
    <>
      {gaps.map((gap, index) => (
        <div
          key={index}
          aria-hidden="true"
          className="bg-muted/70 absolute right-0 left-0"
          style={{ top: pct(gap.start), height: heightPct(gap.end - gap.start) }}
        />
      ))}
    </>
  );
}
