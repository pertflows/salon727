import Link from "next/link";
import { AtSign, Mail, MapPin, Phone } from "lucide-react";

import { Logo } from "@/components/shared/logo";
import { SALON_INFO, SALON_HOURS } from "@/data/salon";
import { formatTime } from "@/lib/utils";

const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export function SiteFooter() {
  return (
    <footer className="border-t bg-card">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-3">
        <div className="space-y-3">
          <Logo />
          <p className="text-muted-foreground max-w-xs text-sm leading-relaxed">
            {SALON_INFO.tagline}. Color, cuts, balayage, and event styling by a
            team that treats every guest like a regular.
          </p>
          <p className="text-muted-foreground text-xs">
            © {new Date().getFullYear()} {SALON_INFO.name}. Demo application —
            not a real business website.
          </p>
        </div>

        <div>
          <h3 className="mb-3 font-serif text-lg font-semibold">Hours</h3>
          <dl className="space-y-1.5 text-sm">
            {WEEKDAYS.map((day, index) => {
              const schedule = SALON_HOURS[index]!;
              return (
                <div key={day} className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">{day}</dt>
                  <dd className="font-medium">
                    {schedule.enabled && schedule.blocks.length > 0
                      ? `${formatTime(schedule.blocks[0]!.start)} – ${formatTime(schedule.blocks[schedule.blocks.length - 1]!.end)}`
                      : "Closed"}
                  </dd>
                </div>
              );
            })}
          </dl>
        </div>

        <div>
          <h3 className="mb-3 font-serif text-lg font-semibold">Visit us</h3>
          <ul className="space-y-2.5 text-sm">
            <li className="flex items-center gap-2.5">
              <MapPin className="text-rose size-4 shrink-0" aria-hidden="true" />
              <span>{SALON_INFO.location}</span>
            </li>
            <li>
              <a
                href={`tel:${SALON_INFO.phone.replace(/\D/g, "")}`}
                className="hover:text-rose flex items-center gap-2.5 transition-colors"
              >
                <Phone className="text-rose size-4 shrink-0" aria-hidden="true" />
                {SALON_INFO.phone}
              </a>
            </li>
            <li>
              <a
                href={`mailto:${SALON_INFO.email}`}
                className="hover:text-rose flex items-center gap-2.5 transition-colors"
              >
                <Mail className="text-rose size-4 shrink-0" aria-hidden="true" />
                {SALON_INFO.email}
              </a>
            </li>
            <li className="flex items-center gap-2.5">
              <AtSign className="text-rose size-4 shrink-0" aria-hidden="true" />
              <span>{SALON_INFO.instagram}</span>
            </li>
          </ul>
          <p className="text-muted-foreground mt-4 text-xs">
            Staff?{" "}
            <Link href="/dashboard" className="hover:text-rose underline underline-offset-2">
              Open the salon dashboard
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
