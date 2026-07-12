import { Hero } from "@/components/marketing/hero";
import { ServiceShowcase } from "@/components/marketing/service-showcase";
import { StylistShowcase } from "@/components/marketing/stylist-showcase";
import { Benefits } from "@/components/marketing/benefits";
import { Testimonials } from "@/components/marketing/testimonials";
import { ContactCta } from "@/components/marketing/contact-cta";

export default function HomePage() {
  return (
    <>
      <Hero />
      <ServiceShowcase />
      <StylistShowcase />
      <Benefits />
      <Testimonials />
      <ContactCta />
    </>
  );
}
