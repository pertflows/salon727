"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, Circle, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

const STORAGE_KEY = "salon727.onboarding";

interface ChecklistItem {
  id: string;
  label: string;
  href: string;
}

const ITEMS: ChecklistItem[] = [
  { id: "calendar", label: "Tour today's calendar", href: "/dashboard/calendar" },
  { id: "appointment", label: "Create an appointment", href: "/dashboard/appointments?new=1" },
  { id: "client", label: "Add a client", href: "/dashboard/clients?new=1" },
  { id: "stylist-link", label: "Copy a stylist's booking link", href: "/dashboard/stylists" },
  { id: "inventory", label: "Review low-stock supplies", href: "/dashboard/inventory" },
  { id: "analytics", label: "Check this month's numbers", href: "/dashboard/analytics" },
];

interface StoredState {
  dismissed: boolean;
  done: string[];
}

function loadState(): StoredState {
  try {
    if (typeof window === "undefined") return { dismissed: false, done: [] };
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (typeof parsed === "object" && parsed !== null) {
        const candidate = parsed as Partial<StoredState>;
        return {
          dismissed: candidate.dismissed === true,
          done: Array.isArray(candidate.done)
            ? candidate.done.filter((d): d is string => typeof d === "string")
            : [],
        };
      }
    }
  } catch {
    // fall through
  }
  return { dismissed: false, done: [] };
}

/**
 * First-run owner checklist. Progress persists locally; dismissible.
 * Only rendered after the demo database has hydrated, so reading
 * localStorage in the initializer is safe.
 */
export function OnboardingChecklist() {
  const [state, setState] = React.useState<StoredState>(loadState);

  if (state.dismissed) return null;

  const save = (next: StoredState) => {
    setState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // best-effort persistence
    }
  };

  const markDone = (id: string) => {
    if (!state.done.includes(id)) {
      save({ ...state, done: [...state.done, id] });
    }
  };

  const progress = Math.round((state.done.length / ITEMS.length) * 100);

  return (
    <Card className="border-gold/40 bg-gold-soft/40">
      <CardHeader>
        <CardTitle className="font-serif text-lg">
          Welcome to your salon dashboard
        </CardTitle>
        <p className="text-muted-foreground text-sm">
          Six quick steps to see everything Salon727 can do.
        </p>
        <Button
          variant="ghost"
          size="icon-sm"
          className="absolute top-4 right-4"
          aria-label="Dismiss checklist"
          onClick={() => save({ ...state, dismissed: true })}
        >
          <X />
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-3">
          <Progress value={progress} className="flex-1" indicatorClassName="bg-gold" />
          <span className="text-muted-foreground text-xs font-medium">
            {state.done.length}/{ITEMS.length}
          </span>
        </div>
        <ul className="grid gap-1.5 sm:grid-cols-2">
          {ITEMS.map((item) => {
            const done = state.done.includes(item.id);
            return (
              <li key={item.id}>
                <Link
                  href={item.href}
                  onClick={() => markDone(item.id)}
                  className={cn(
                    "hover:bg-card/70 flex items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors",
                    done && "text-muted-foreground line-through"
                  )}
                >
                  {done ? (
                    <CheckCircle2 className="text-sage size-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <Circle className="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
                  )}
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
