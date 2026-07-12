import type { Metadata } from "next";
import localFont from "next/font/local";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const playfair = localFont({
  src: [
    { path: "../fonts/playfair-display.woff2", weight: "400 900", style: "normal" },
    { path: "../fonts/playfair-display-italic.woff2", weight: "400 900", style: "italic" },
  ],
  variable: "--font-playfair",
  display: "swap",
});

const inter = localFont({
  src: [{ path: "../fonts/inter.woff2", weight: "100 900", style: "normal" }],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Salon727 — Premium Hair Salon in Long Island, NY",
    template: "%s · Salon727",
  },
  description:
    "Salon727 is a premium hair salon in Long Island, New York. Book color, balayage, cuts, blowouts, and event styling with our expert stylists.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body
        className={`${playfair.variable} ${inter.variable} font-sans antialiased`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
