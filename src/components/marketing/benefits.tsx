import { CalendarCheck, HeartHandshake, Palette, Timer } from "lucide-react";

const BENEFITS = [
  {
    icon: Palette,
    title: "Color you can trust",
    description:
      "Master colorists trained in dimensional, corrective, and lived-in color — with a real consultation before anything touches your hair.",
  },
  {
    icon: CalendarCheck,
    title: "Book online, anytime",
    description:
      "See real availability for every stylist and lock in your time in under a minute — no phone tag required.",
  },
  {
    icon: Timer,
    title: "On time, every time",
    description:
      "We build cleanup time into every appointment so your stylist is ready when you are — not twenty minutes later.",
  },
  {
    icon: HeartHandshake,
    title: "A team that remembers you",
    description:
      "Your formulas, preferences, and sensitivities are on file, so every visit picks up right where the last one ended.",
  },
];

export function Benefits() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-24">
      <div className="mb-10 max-w-lg space-y-3">
        <p className="text-rose text-xs font-medium tracking-widest uppercase">
          Why Salon727
        </p>
        <h2 className="font-serif text-4xl font-semibold tracking-tight text-balance">
          A better salon experience, start to finish
        </h2>
      </div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {BENEFITS.map((benefit) => (
          <div
            key={benefit.title}
            className="bg-card rounded-xl border p-6 shadow-soft"
          >
            <span className="bg-rose-soft text-rose mb-4 flex size-11 items-center justify-center rounded-lg">
              <benefit.icon className="size-5" aria-hidden="true" />
            </span>
            <h3 className="mb-2 font-serif text-lg font-semibold">
              {benefit.title}
            </h3>
            <p className="text-muted-foreground text-sm leading-relaxed">
              {benefit.description}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
