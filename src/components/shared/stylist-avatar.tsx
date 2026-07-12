import { cn, initials } from "@/lib/utils";
import type { Stylist } from "@/types";

const SIZES = {
  sm: "size-8 text-xs",
  md: "size-10 text-sm",
  lg: "size-14 text-lg",
  xl: "size-24 text-3xl",
  "2xl": "size-32 text-4xl",
} as const;

/**
 * Locally-generated stylist visual: initials over a brand gradient.
 * No remote images that could break during a demo.
 */
export function StylistAvatar({
  stylist,
  size = "md",
  className,
}: {
  stylist: Pick<Stylist, "name" | "avatarGradient">;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  const [from, to] = stylist.avatarGradient;
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-serif font-semibold text-white select-none",
        SIZES[size],
        className
      )}
      style={{
        backgroundImage: `linear-gradient(135deg, ${from}, ${to})`,
      }}
    >
      {initials(stylist.name)}
    </span>
  );
}
