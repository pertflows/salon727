/** Helpers for shareable booking links (used by copy-link buttons). */

export function salonBookingUrl(): string {
  const origin =
    typeof window !== "undefined" ? window.location.origin : "";
  return `${origin}/book`;
}

export function stylistBookingUrl(slug: string): string {
  const origin =
    typeof window !== "undefined" ? window.location.origin : "";
  return `${origin}/book/${slug}`;
}

export async function copyBookingLink(stylistSlug?: string): Promise<void> {
  const url = stylistSlug ? stylistBookingUrl(stylistSlug) : salonBookingUrl();
  await navigator.clipboard.writeText(url);
}
