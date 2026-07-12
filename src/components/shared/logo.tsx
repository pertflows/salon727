import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Text-based Salon727 logo treatment — no external asset required.
 */
export function Logo({
  className,
  href = "/",
  tone = "dark",
}: {
  className?: string;
  href?: string;
  tone?: "dark" | "light";
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group inline-flex items-baseline gap-0.5 font-serif text-2xl font-semibold tracking-tight",
        tone === "dark" ? "text-foreground" : "text-sidebar-foreground",
        className
      )}
      aria-label="Salon727 home"
    >
      <span>Salon</span>
      <span className="text-rose italic transition-colors group-hover:text-rose/80">
        727
      </span>
    </Link>
  );
}
