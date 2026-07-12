import Link from "next/link";
import { ArrowRight, Sparkles, Star } from "lucide-react";

import { Button } from "@/components/ui/button";
import { SALON_INFO } from "@/data/salon";

export function Hero() {
  return (
    <section className="relative overflow-hidden">
      {/* Decorative gradient field — pure CSS, no external assets */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="bg-rose/15 absolute -top-24 right-[-10%] size-[28rem] rounded-full blur-3xl" />
        <div className="bg-gold/15 absolute top-40 left-[-8%] size-80 rounded-full blur-3xl" />
        <div className="bg-sage/10 absolute bottom-[-20%] right-[20%] size-96 rounded-full blur-3xl" />
      </div>

      <div className="relative mx-auto grid max-w-6xl gap-12 px-4 pt-16 pb-20 sm:px-6 md:grid-cols-[1.15fr_0.85fr] md:items-center md:pt-24 md:pb-28">
        <div className="space-y-7">
          <p className="text-rose inline-flex items-center gap-2 rounded-full border border-rose/25 bg-rose-soft/60 px-3.5 py-1.5 text-xs font-medium tracking-wide uppercase">
            <Sparkles className="size-3.5" aria-hidden="true" />
            {SALON_INFO.location}
          </p>
          <h1 className="font-serif text-5xl leading-[1.05] font-semibold tracking-tight text-balance sm:text-6xl md:text-7xl">
            Hair that feels like{" "}
            <em className="text-rose">you</em>, only better.
          </h1>
          <p className="text-muted-foreground max-w-lg text-lg leading-relaxed">
            Dimensional color, lived-in balayage, precision cuts, and
            camera-ready styling — from a team of five artists who take the
            time to get it right.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Button asChild size="lg" variant="rose">
              <Link href="/book">
                Book an appointment
                <ArrowRight data-icon="inline-end" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/services">Explore services</Link>
            </Button>
          </div>
          <div className="flex items-center gap-3 pt-1">
            <span className="flex" aria-hidden="true">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className="fill-gold text-gold size-4" />
              ))}
            </span>
            <p className="text-muted-foreground text-sm">
              4.9 from 300+ Long Island guests
            </p>
          </div>
        </div>

        {/* Editorial composition card — locally generated visual treatment */}
        <div className="relative mx-auto w-full max-w-sm md:max-w-none">
          <div className="border-gold/30 bg-card relative aspect-[4/5] overflow-hidden rounded-2xl border shadow-lifted">
            <div
              aria-hidden="true"
              className="absolute inset-0"
              style={{
                backgroundImage:
                  "linear-gradient(160deg, #f6ebe7 0%, #f4e4e2 34%, #e9d3c8 60%, #b76e79 130%)",
              }}
            />
            <div className="absolute inset-0 flex flex-col justify-between p-6">
              <p className="font-serif text-7xl leading-none font-semibold text-rose/25 select-none">
                727
              </p>
              <div className="space-y-4">
                <blockquote className="font-serif text-2xl leading-snug text-foreground/85">
                  “The first salon where I didn’t have to explain my hair
                  twice.”
                </blockquote>
                <p className="text-foreground/60 text-sm">
                  — Emily H., guest since 2021
                </p>
              </div>
            </div>
          </div>
          <div className="bg-card absolute -bottom-5 -left-4 hidden rounded-xl border px-4 py-3 shadow-lifted sm:block">
            <p className="text-muted-foreground text-xs">Online booking</p>
            <p className="text-sm font-semibold">
              Openings this week · 5 stylists
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
