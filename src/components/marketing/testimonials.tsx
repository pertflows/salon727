import { Star } from "lucide-react";

const TESTIMONIALS = [
  {
    quote:
      "Mia's balayage is the best investment I've made in my hair. Four months later it still grows out beautifully — no harsh lines, no panic appointments.",
    name: "Rachel N.",
    detail: "Balayage guest · 2 years",
  },
  {
    quote:
      "I booked online at 11pm for the next weekend, got a reminder text, and walked out with the exact color from my inspiration photo. Effortless.",
    name: "Emily H.",
    detail: "Color guest · 3 years",
  },
  {
    quote:
      "Chloe styled my entire bridal party of six and had us photo-ready ahead of schedule. My updo survived twelve hours of dancing.",
    name: "Nicole B.",
    detail: "Bridal party · June 2025",
  },
];

export function Testimonials() {
  return (
    <section className="border-y bg-card/60">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-24">
        <div className="mb-10 max-w-lg space-y-3">
          <p className="text-rose text-xs font-medium tracking-widest uppercase">
            Guest love
          </p>
          <h2 className="font-serif text-4xl font-semibold tracking-tight text-balance">
            Don’t take our word for it
          </h2>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {TESTIMONIALS.map((testimonial) => (
            <figure
              key={testimonial.name}
              className="bg-card flex flex-col gap-4 rounded-xl border p-6 shadow-soft"
            >
              <span className="flex" aria-label="5 out of 5 stars">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className="fill-gold text-gold size-4"
                    aria-hidden="true"
                  />
                ))}
              </span>
              <blockquote className="font-serif text-lg leading-relaxed">
                “{testimonial.quote}”
              </blockquote>
              <figcaption className="mt-auto">
                <p className="text-sm font-semibold">{testimonial.name}</p>
                <p className="text-muted-foreground text-xs">
                  {testimonial.detail}
                </p>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
