"use client";

import { RotateCcw, TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-6 px-4 text-center">
      <span className="bg-destructive/10 text-destructive flex size-14 items-center justify-center rounded-full">
        <TriangleAlert className="size-6" aria-hidden="true" />
      </span>
      <div className="space-y-2">
        <h1 className="font-serif text-3xl font-semibold">
          Something went wrong
        </h1>
        <p className="text-muted-foreground max-w-md text-sm">
          An unexpected error occurred{error.digest ? ` (${error.digest})` : ""}.
          Your demo data is safe — try again, or reset demo data from
          Dashboard → Settings if the problem persists.
        </p>
      </div>
      <Button onClick={reset} variant="rose">
        <RotateCcw data-icon="inline-start" />
        Try again
      </Button>
    </div>
  );
}
