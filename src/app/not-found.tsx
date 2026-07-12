import Link from "next/link";
import { Scissors } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Logo } from "@/components/shared/logo";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-6 px-4 text-center">
      <Logo />
      <span className="bg-secondary text-muted-foreground flex size-14 items-center justify-center rounded-full">
        <Scissors className="size-6" aria-hidden="true" />
      </span>
      <div className="space-y-2">
        <h1 className="font-serif text-4xl font-semibold">
          This page got a little too much taken off
        </h1>
        <p className="text-muted-foreground">
          The page you’re looking for doesn’t exist or has moved.
        </p>
      </div>
      <div className="flex gap-3">
        <Button asChild variant="rose">
          <Link href="/">Back to Salon727</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/book">Book an appointment</Link>
        </Button>
      </div>
    </div>
  );
}
