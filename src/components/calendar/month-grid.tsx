"use client";

import { addDays, endOfMonth, startOfMonth, startOfWeek } from "date-fns";

import type { AppointmentView } from "@/lib/appointments";
import type { DateKey } from "@/types";
import { fromDateKey, toDateKey, todayKey } from "@/lib/dates";
import { clientFullName } from "@/lib/clients";
import { cn, formatTime } from "@/lib/utils";

const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function MonthGrid({
  anchor,
  eventsByDate,
  onDayClick,
  onEventClick,
}: {
  anchor: DateKey;
  eventsByDate: Map<DateKey, AppointmentView[]>;
  onDayClick: (date: DateKey) => void;
  onEventClick: (appointmentId: string) => void;
}) {
  const monthStart = startOfMonth(fromDateKey(anchor));
  const gridStart = startOfWeek(monthStart);
  const monthEnd = endOfMonth(monthStart);
  const today = todayKey();

  const weeks: DateKey[][] = [];
  let cursor = gridStart;
  while (cursor <= monthEnd || weeks.length < 5) {
    const week: DateKey[] = [];
    for (let i = 0; i < 7; i++) {
      week.push(toDateKey(cursor));
      cursor = addDays(cursor, 1);
    }
    weeks.push(week);
    if (weeks.length >= 6) break;
  }

  const monthPrefix = anchor.slice(0, 7);

  return (
    <div className="bg-card overflow-hidden rounded-xl border shadow-soft">
      <div className="grid grid-cols-7 border-b">
        {WEEKDAY_LABELS.map((label) => (
          <div
            key={label}
            className="text-muted-foreground px-2 py-2 text-center text-xs font-medium tracking-wide uppercase"
          >
            {label}
          </div>
        ))}
      </div>
      {weeks.map((week, weekIndex) => (
        <div key={weekIndex} className="grid grid-cols-7 border-b last:border-0">
          {week.map((date) => {
            const inMonth = date.startsWith(monthPrefix);
            const events = eventsByDate.get(date) ?? [];
            const visible = events.slice(0, 3);
            return (
              <div
                key={date}
                className={cn(
                  "min-h-24 border-l p-1.5 first:border-0",
                  !inMonth && "bg-muted/40"
                )}
              >
                <button
                  type="button"
                  onClick={() => onDayClick(date)}
                  className={cn(
                    "mb-1 flex size-6 items-center justify-center rounded-full text-xs font-medium transition-colors",
                    date === today
                      ? "bg-rose text-rose-foreground"
                      : "hover:bg-secondary",
                    !inMonth && "text-muted-foreground"
                  )}
                  aria-label={`Open day view for ${date}`}
                >
                  {Number(date.slice(8))}
                </button>
                <div className="space-y-1">
                  {visible.map(({ appointment, client, stylist }) => (
                    <button
                      key={appointment.id}
                      type="button"
                      onClick={() => onEventClick(appointment.id)}
                      className="block w-full truncate rounded px-1.5 py-0.5 text-left text-[10px] leading-tight font-medium transition-transform hover:scale-[1.02]"
                      style={{
                        backgroundColor: `${stylist?.calendarColor ?? "#b76e79"}22`,
                        color: stylist?.calendarColor ?? "#b76e79",
                      }}
                    >
                      {formatTime(appointment.startMin)}{" "}
                      {client ? clientFullName(client).split(" ")[0] : ""}
                    </button>
                  ))}
                  {events.length > 3 ? (
                    <button
                      type="button"
                      onClick={() => onDayClick(date)}
                      className="text-muted-foreground hover:text-foreground block px-1.5 text-[10px]"
                    >
                      +{events.length - 3} more
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
